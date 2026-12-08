"""Voces en español instaladas en Windows (System.Speech). Sin costo ni claves."""

import base64
import logging
import shutil
import subprocess

from app.services.tts.types import Speech, TTSError

log = logging.getLogger(__name__)


# El texto y la voz llegan en base64: nada del texto se interpreta como código de PowerShell.
_PS_SCRIPT = r"""
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$texto = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('__TEXTO__'))
$preferida = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('__VOZ__'))
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voces = @($s.GetInstalledVoices() |
  Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'es*' })
$v = $null
if ($preferida) {
  $v = $voces | Where-Object { $_.VoiceInfo.Name -eq $preferida } | Select-Object -First 1
}
foreach ($c in @('es-EC', 'es-MX', 'es-US', 'es-419', 'es-ES')) {
  if (-not $v) {
    $v = $voces | Where-Object { $_.VoiceInfo.Culture.Name -eq $c } | Select-Object -First 1
  }
}
if (-not $v) { $v = $voces | Select-Object -First 1 }
if (-not $v) { exit 3 }
if (-not $texto) { [Console]::Out.Write($v.VoiceInfo.Name); exit 0 }
$s.SelectVoice($v.VoiceInfo.Name)
$s.Rate = 1
$ms = New-Object IO.MemoryStream
$s.SetOutputToWaveStream($ms)
$s.Speak($texto)
$s.Dispose()
[Console]::Out.Write([Convert]::ToBase64String($ms.ToArray()))
"""


def _b64(text: str) -> str:
    return base64.b64encode(text.encode("utf-8")).decode("ascii")


class WindowsTTSProvider:
    """Voces de Windows vía PowerShell. Todo en memoria: no escribe archivos."""

    name = "windows"

    def __init__(self, voice: str, timeout: float) -> None:
        self._voice = voice
        self._timeout = timeout
        self._voice_name: str | None = None
        self._checked = False

    def _run(self, text: str) -> str:
        powershell = shutil.which("powershell.exe") or shutil.which("powershell")
        if not powershell:
            raise TTSError("PowerShell no está disponible")
        script = _PS_SCRIPT.replace("__TEXTO__", _b64(text)).replace("__VOZ__", _b64(self._voice))
        encoded = base64.b64encode(script.encode("utf-16-le")).decode("ascii")
        try:
            result = subprocess.run(  # noqa: S603
                [
                    powershell,
                    "-NoProfile",
                    "-NonInteractive",
                    "-ExecutionPolicy",
                    "Bypass",
                    "-EncodedCommand",
                    encoded,
                ],
                capture_output=True,
                timeout=self._timeout,
                check=False,
            )
        except (OSError, subprocess.TimeoutExpired) as exc:
            raise TTSError(f"PowerShell falló: {type(exc).__name__}") from None
        if result.returncode == 3:
            raise TTSError("Windows no tiene voces en español instaladas")
        if result.returncode != 0:
            raise TTSError(f"PowerShell terminó con código {result.returncode}")
        return result.stdout.decode("ascii", errors="ignore").strip()

    def voice_name(self) -> str | None:
        if not self._checked:
            self._checked = True
            try:
                self._voice_name = self._run("") or None
            except TTSError as exc:
                log.warning("Voz de Windows no disponible: %s", exc)
                self._voice_name = None
        return self._voice_name

    def synthesize(self, text: str) -> Speech:
        output = self._run(text)
        try:
            audio = base64.b64decode(output, validate=True)
        except ValueError:
            raise TTSError("Respuesta de PowerShell inválida") from None
        if not audio:
            raise TTSError("Audio vacío")
        return Speech(audio, "audio/wav")
