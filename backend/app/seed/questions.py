"""Las 10 preguntas de demostración (documento de arquitectura, sección 9).

Lenguaje neutro en género. Ninguna toca atracción, pareja, apariencia, religión,
política, salud, familia, dirección ni colegio.

Cada opción: (etiqueta, icono Lucide, palabras clave para el modo mock,
etiquetas de afinidad para el dúo, rasgos para el perfil).
"""

from decimal import Decimal
from typing import NamedTuple

from app.models.enums import QuestionCategory as C


class OptionSeed(NamedTuple):
    label: str
    icon: str
    keywords: list[str]
    affinity: list[str]
    traits: list[str]


class QuestionSeed(NamedTuple):
    category: C
    prompt: str
    live_label: str
    weight: Decimal
    options: list[OptionSeed]


Op = OptionSeed

QUESTIONS: list[QuestionSeed] = [
    QuestionSeed(
        C.MUSIC,
        "Empecemos con música: ¿qué no puede faltar en tu playlist?",
        "La música del grupo",
        Decimal("1.20"),
        [
            Op("Pop", "music", ["pop"], ["ritmo"], ["musica", "social"]),
            Op(
                "Rock", "guitar", ["rock", "metal", "guitarra"], ["energia"], ["musica", "aventura"]
            ),
            Op(
                "Reguetón",
                "disc-3",
                ["regueton", "reggaeton", "perreo", "urbano"],
                ["ritmo"],
                ["musica", "social"],
            ),
            Op(
                "Electrónica",
                "audio-waveform",
                ["electronica", "edm", "techno", "house"],
                ["energia"],
                ["musica", "tecnologia"],
            ),
            Op(
                "Otra",
                "sparkles",
                ["otra", "otro", "de todo", "salsa", "cumbia", "jazz"],
                [],
                ["musica", "curiosidad"],
            ),
        ],
    ),
    QuestionSeed(
        C.GENERAL,
        "¿Qué plan te suena mejor para un sábado?",
        "El plan ideal del sábado",
        Decimal("1.00"),
        [
            Op(
                "Tarde de películas",
                "film",
                ["pelicula", "peliculas", "cine"],
                ["tranquilo"],
                ["calma", "creatividad"],
            ),
            Op(
                "Aventura al aire libre",
                "mountain",
                ["aventura", "aire libre", "montana", "caminar", "excursion"],
                ["aire_libre"],
                ["aventura", "deporte"],
            ),
            Op(
                "Salir con amigos",
                "users",
                ["amigos", "salir", "panas", "parche"],
                ["grupo"],
                ["social", "humor"],
            ),
            Op(
                "Quedarme en casa",
                "house",
                ["casa", "quedarme", "dormir", "descansar"],
                ["tranquilo"],
                ["calma", "tecnologia"],
            ),
        ],
    ),
    QuestionSeed(
        C.PERSONALITY,
        "Ahora cuéntame de ti: ¿qué te describe mejor?",
        "Cómo se describe el grupo",
        Decimal("1.50"),
        [
            Op(
                "Espíritu aventurero",
                "compass",
                ["aventurero", "aventurera", "aventura", "explorar"],
                ["activo"],
                ["aventura"],
            ),
            Op(
                "Mucha calma",
                "leaf",
                ["calma", "tranquilo", "tranquila", "relajado", "relajada"],
                ["tranquilo"],
                ["calma"],
            ),
            Op(
                "Pura creatividad",
                "palette",
                ["creativo", "creativa", "creatividad", "arte"],
                ["ideas"],
                ["creatividad"],
            ),
            Op(
                "Alma sociable",
                "smile",
                ["sociable", "social", "amigable", "hablador", "habladora"],
                ["activo"],
                ["social"],
            ),
        ],
    ),
    QuestionSeed(
        C.MOVIES_SERIES,
        "¿Qué género de películas o series te engancha más?",
        "Películas y series favoritas",
        Decimal("1.00"),
        [
            Op(
                "Comedia",
                "laugh",
                ["comedia", "risa", "chistes", "graciosas"],
                ["ligero"],
                ["humor"],
            ),
            Op(
                "Acción y aventura",
                "zap",
                ["accion", "aventura", "peleas"],
                ["emocion"],
                ["aventura"],
            ),
            Op(
                "Terror y misterio",
                "ghost",
                ["terror", "miedo", "misterio", "suspenso"],
                ["emocion"],
                ["curiosidad"],
            ),
            Op(
                "Animación",
                "clapperboard",
                ["animacion", "animadas", "anime", "dibujos"],
                ["ligero"],
                ["creatividad"],
            ),
            Op(
                "Ciencia ficción y fantasía",
                "rocket",
                ["ciencia ficcion", "fantasia", "espacio", "magia"],
                ["imaginacion"],
                ["curiosidad", "tecnologia"],
            ),
        ],
    ),
    QuestionSeed(
        C.ACTIVITIES,
        "¿Qué es lo que más disfrutas en tu tiempo libre?",
        "Tiempo libre del grupo",
        Decimal("1.20"),
        [
            Op(
                "Hacer deporte",
                "dumbbell",
                ["deporte", "futbol", "basquet", "correr", "entrenar"],
                ["activo"],
                ["deporte"],
            ),
            Op(
                "Videojuegos",
                "gamepad-2",
                ["videojuegos", "juegos", "jugar", "consola", "gaming"],
                ["pantalla"],
                ["tecnologia"],
            ),
            Op(
                "Leer o escribir",
                "book-open",
                ["leer", "libros", "escribir", "lectura"],
                ["tranquilo"],
                ["curiosidad", "calma"],
            ),
            Op(
                "Dibujar o crear",
                "pen-tool",
                ["dibujar", "crear", "pintar", "manualidades"],
                ["arte"],
                ["creatividad"],
            ),
            Op(
                "Tocar música",
                "piano",
                ["tocar", "musica", "instrumento", "cantar"],
                ["arte"],
                ["musica", "creatividad"],
            ),
        ],
    ),
    QuestionSeed(
        C.HOBBIES,
        "Si pudieras aprender algo nuevo esta semana, ¿qué sería?",
        "Lo que el grupo quiere aprender",
        Decimal("1.20"),
        [
            Op("Cocinar", "chef-hat", ["cocinar", "cocina", "recetas"], ["manos"], ["creatividad"]),
            Op(
                "Programar",
                "code",
                ["programar", "codigo", "programacion", "apps"],
                ["pantalla"],
                ["tecnologia", "curiosidad"],
            ),
            Op(
                "Un instrumento",
                "piano",
                ["instrumento", "guitarra", "piano", "bateria"],
                ["arte"],
                ["musica"],
            ),
            Op(
                "Un deporte nuevo",
                "bike",
                ["deporte", "skate", "surf", "natacion"],
                ["activo"],
                ["deporte", "aventura"],
            ),
            Op(
                "Un idioma",
                "languages",
                ["idioma", "ingles", "frances", "japones", "coreano"],
                ["mundo"],
                ["curiosidad", "social"],
            ),
        ],
    ),
    QuestionSeed(
        C.ENTERTAINMENT,
        "¿Qué tipo de contenido ves más?",
        "El contenido que más ven",
        Decimal("1.00"),
        [
            Op(
                "Videos cortos",
                "smartphone",
                ["videos cortos", "reels", "shorts", "tiktok"],
                ["pantalla"],
                ["humor"],
            ),
            Op(
                "Streams en vivo",
                "radio",
                ["streams", "en vivo", "streamers", "twitch"],
                ["pantalla"],
                ["tecnologia", "social"],
            ),
            Op("Series", "tv", ["series", "serie", "maraton"], ["historias"], ["calma"]),
            Op(
                "Podcasts",
                "headphones",
                ["podcast", "podcasts", "escuchar"],
                ["historias"],
                ["curiosidad"],
            ),
        ],
    ),
    QuestionSeed(
        C.PERSONALITY,
        "En un trabajo en grupo, ¿qué papel tomas?",
        "Los roles en el grupo",
        Decimal("1.50"),
        [
            Op(
                "Organizo todo",
                "clipboard-list",
                ["organizo", "organizar", "lider", "planifico"],
                ["lider"],
                ["social"],
            ),
            Op(
                "Pongo las ideas",
                "lightbulb",
                ["ideas", "idea", "creativo", "creativa"],
                ["lider"],
                ["creatividad"],
            ),
            Op(
                "Pongo el buen humor",
                "smile-plus",
                ["humor", "chistes", "risa", "animo"],
                ["ambiente"],
                ["humor", "social"],
            ),
            Op(
                "Apoyo donde haga falta",
                "hand-heart",
                ["apoyo", "ayudo", "ayudar", "lo que falte"],
                ["ambiente"],
                ["calma", "social"],
            ),
        ],
    ),
    QuestionSeed(
        C.GENERAL,
        "Pregunta importante: ¿dulce, salado o picante?",
        "Dulce, salado o picante",
        Decimal("0.80"),
        [
            Op("Dulce", "candy", ["dulce", "chocolate", "postre"], ["dulce"], ["calma"]),
            Op("Salado", "pizza", ["salado", "papas", "pizza"], ["salado"], ["social"]),
            Op("Picante", "flame", ["picante", "aji", "picoso"], ["picante"], ["aventura"]),
            Op(
                "Todo me gusta",
                "utensils",
                ["todo", "todos", "de todo"],
                ["dulce", "salado", "picante"],
                ["curiosidad"],
            ),
        ],
    ),
    QuestionSeed(
        C.GENERAL,
        "Última: si mañana viajaras dentro de Ecuador, ¿a dónde irías?",
        "El viaje soñado por Ecuador",
        Decimal("1.00"),
        [
            Op("Costa", "waves", ["costa", "playa", "mar"], ["playa"], ["social", "calma"]),
            Op(
                "Sierra",
                "mountain-snow",
                ["sierra", "montana", "volcan", "nevado"],
                ["montana", "naturaleza"],
                ["aventura"],
            ),
            Op(
                "Amazonía",
                "trees",
                ["amazonia", "oriente", "selva"],
                ["naturaleza"],
                ["aventura", "curiosidad"],
            ),
            Op(
                "Galápagos",
                "fish",
                ["galapagos", "islas", "tortugas"],
                ["naturaleza", "playa"],
                ["curiosidad"],
            ),
        ],
    ),
]
