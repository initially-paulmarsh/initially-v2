const SIZE = 4
const TILE_COUNT = SIZE * SIZE
const DAY_MS = 86_400_000

export const MINI_GAME_TITLES = { trail: 'Initials Trail', grid: 'Target Grid' }

const TRAILS = [
  ['In the garden', ['SEED', 'SHOVEL', 'DAISY'], ['A plant starts here', 'Tool for digging', 'Flower with white petals']],
  ['By the sea', ['SHELL', 'TIDE', 'BEACH'], ['Something a crab might live in', 'The regular rise and fall of the sea', 'A sandy place by the water']],
  ['In the kitchen', ['WHISK', 'SPOON', 'FLOUR'], ['Tool for beating eggs', 'Utensil for eating soup', 'Powder used to make bread']],
  ['Night sky', ['MOON', 'ORBIT', 'COMET'], ['Earth’s natural satellite', 'The path a planet travels', 'A visitor with an icy tail']],
  ['On the move', ['TRAIN', 'FERRY', 'PLANE'], ['It travels on tracks', 'A boat that takes people across', 'It has wings and a cockpit']],
  ['Woodland', ['ACORN', 'MOSS', 'FERN'], ['The seed of an oak', 'A soft green plant found on stones', 'A plant with fronds']],
  ['At the desk', ['PENCIL', 'RULER', 'PAPER'], ['Something you can write with and erase', 'Tool for drawing a straight line', 'A sheet you can write on']],
  ['Making music', ['PIANO', 'DRUM', 'VIOLIN'], ['Instrument with black and white keys', 'You strike it to keep a beat', 'A string instrument played with a bow']],
  ['At the market', ['APPLE', 'BREAD', 'HONEY'], ['The fruit in a classic crumble', 'A loaf you can slice', 'The sweet food bees make']],
  ['On the farm', ['SHEEP', 'HORSE', 'BARN'], ['An animal that gives wool', 'An animal you can ride', 'A building that might store hay']],
  ['In the rain', ['CLOUD', 'PUDDLE', 'COAT'], ['It might hide the sun', 'A small pool on the pavement', 'Outer layer that keeps you dry']],
  ['On the trail', ['BOOTS', 'MAP', 'TORCH'], ['Sturdy footwear for a hike', 'Something that shows where you are', 'A light you carry in the dark']],
  ['On paper', ['STAMP', 'LETTER', 'POST'], ['It goes in the corner of an envelope', 'A written message you might mail', 'Mail delivered to your door']],
  ['At the cinema', ['SCREEN', 'SEAT', 'FILM'], ['The picture is projected onto it', 'Where you sit during the show', 'Another word for a movie']],
  ['Cold outside', ['FROST', 'SCARF', 'GLOVE'], ['Ice crystals that coat the grass', 'Something warm you tie around your neck', 'Something warm you wear on one hand']],
  ['Time to cook', ['OVEN', 'TIMER', 'APRON'], ['Where you bake a cake', 'A device that rings when time is up', 'It protects your clothes while cooking']],
  ['A picnic', ['BASKET', 'JUICE', 'GRAPE'], ['A container with a handle', 'A drink squeezed from fruit', 'A small fruit that grows in bunches']],
  ['At the museum', ['FRAME', 'FOSSIL', 'LABEL'], ['It surrounds a painting', 'A trace of ancient life preserved in rock', 'A small sign that identifies an object']],
  ['On the ice', ['SKATE', 'RINK', 'PUCK'], ['A boot with a blade', 'The surface where ice hockey is played', 'The disc hockey players hit']],
  ['A cup of tea', ['KETTLE', 'SUGAR', 'MUG'], ['A pot for boiling water', 'Sweet crystals you can stir in', 'A cup with a handle']],
  ['At the beach', ['WAVE', 'DUNE', 'KITE'], ['A moving swell of water', 'A mound of sand shaped by wind', 'A toy that flies on a string']],
  ['Under the sea', ['CORAL', 'KELP', 'WHALE'], ['It forms bright underwater reefs', 'A large brown seaweed', 'A very large marine mammal']],
  ['In the attic', ['BOX', 'TRUNK', 'DUST'], ['A container with four sides', 'A large chest for storing belongings', 'Fine particles that settle on furniture']],
  ['At the bakery', ['BUN', 'YEAST', 'DOUGH'], ['A small bread roll', 'It helps bread rise', 'The mixture you knead before baking']],
  ['A day at school', ['CHALK', 'DESK', 'BELL'], ['You can write on a blackboard with it', 'Furniture you work at', 'It rings at the end of class']],
  ['Fruit bowl', ['PEACH', 'LEMON', 'PEAR'], ['A soft fruit with a fuzzy skin', 'A yellow citrus fruit', 'A fruit that is wider at the bottom']],
  ['Birdwatching', ['ROBIN', 'NEST', 'WREN'], ['A bird with a red breast', 'Where a bird lays its eggs', 'A tiny brown bird with an upright tail']],
  ['In the park', ['BENCH', 'POND', 'SWING'], ['A seat shared by several people', 'A small body of still water', 'A seat that hangs from ropes']],
  ['At the theatre', ['STAGE', 'SCRIPT', 'CAST'], ['Where actors perform', 'The written dialogue of a play', 'The actors in a production']],
  ['On a bike', ['PEDAL', 'CHAIN', 'BRAKE'], ['You push it with your foot', 'It carries power to the rear wheel', 'You use it to slow down']],
  ['By the fire', ['FLAME', 'SMOKE', 'EMBER'], ['The bright part of a fire', 'It rises from burning wood', 'A glowing piece of coal or wood']],
  ['On a shelf', ['NOVEL', 'INDEX', 'SPINE'], ['A long work of fiction', 'An alphabetical guide at the back', 'The bound edge you see on a bookshelf']],
]

const SNAKE = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12]
const FILLER = 'ETAOINSHRDLU'

function dayNumber(date) {
  return Math.floor(Date.parse(date + 'T00:00:00Z') / DAY_MS)
}

function randomFor(seed) {
  let state = seed >>> 0
  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * limit)
  }
}

export function neighboringTiles(first, second) {
  return Math.abs(Math.floor(first / SIZE) - Math.floor(second / SIZE))
    + Math.abs(first % SIZE - second % SIZE) === 1
}

export function makeInitialsTrail(date) {
  const day = dayNumber(date)
  const random = randomFor(day * 7919)
  const [theme, answers, prompts] = TRAILS[day % TRAILS.length]
  const order = [0, 1, 2]
  for (let i = order.length - 1; i > 0; i--) {
    const other = random(i + 1)
    const previous = order[i]
    order[i] = order[other]
    order[other] = previous
  }
  const clues = order.map((index) => ({ answer: answers[index], prompt: prompts[index] }))
  const orientation = random(8)
  const trail = SNAKE.map((index) => {
    let row = Math.floor(index / SIZE)
    let column = index % SIZE
    if (orientation & 1) [row, column] = [column, row]
    if (orientation & 2) row = SIZE - 1 - row
    if (orientation & 4) column = SIZE - 1 - column
    return row * SIZE + column
  })
  const sequence = clues.map(({ answer }) => answer).join('')
  const offset = random(TILE_COUNT - sequence.length + 1)
  const letters = Array.from({ length: TILE_COUNT }, () => FILLER[random(FILLER.length)])
  for (let i = 0; i < sequence.length; i++) letters[trail[offset + i]] = sequence[i]
  return { theme, clues, letters }
}

function permutations(columns) {
  if (!columns.length) return [[]]
  return columns.flatMap((column) =>
    permutations(columns.filter((other) => other !== column)).map((tail) => [column, ...tail]),
  )
}

const COLUMN_ORDERS = permutations([0, 1, 2, 3])

export function gridTotal(numbers, selection) {
  return selection.reduce((sum, column, row) => column === null ? sum : sum + numbers[row * SIZE + column], 0)
}

export function isTargetGridSolved(puzzle, selection) {
  return selection.length === SIZE
    && selection.every((column) => Number.isInteger(column) && column >= 0 && column < SIZE)
    && new Set(selection).size === SIZE
    && gridTotal(puzzle.numbers, selection) === puzzle.target
}

export function makeTargetGrid(date) {
  const random = randomFor(dayNumber(date) * 3779 + 919)
  for (let attempt = 0; attempt < 128; attempt++) {
    const numbers = Array.from({ length: TILE_COUNT }, () => random(9) + 1)
    const totals = new Map()
    for (const order of COLUMN_ORDERS) {
      const total = gridTotal(numbers, order)
      totals.set(total, (totals.get(total) ?? 0) + 1)
    }
    const uniqueTotals = [...totals].filter(([total, count]) => total >= 14 && total <= 26 && count === 1)
    if (uniqueTotals.length) return { numbers, target: uniqueTotals[random(uniqueTotals.length)][0] }
  }

  return { numbers: [1, 5, 8, 8, 7, 8, 8, 6, 1, 5, 7, 3, 9, 8, 9, 8], target: 20 }
}

const STORAGE_KEY = 'initially_mini_games_v1'

function emptyProgress() {
  return { solvedClues: 0, path: [], selection: [null, null, null, null] }
}

export function readMiniGameProgress() {
  const empty = emptyProgress()
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (typeof saved?.date !== 'string') return null
    const solvedClues = Number.isInteger(saved.solvedClues)
      && saved.solvedClues >= 0 && saved.solvedClues <= 3 ? saved.solvedClues : 0
    const path = Array.isArray(saved.path) && saved.path.length <= TILE_COUNT
      && new Set(saved.path).size === saved.path.length
      && saved.path.every((index, i) => Number.isInteger(index) && index >= 0 && index < TILE_COUNT
        && (i === 0 || neighboringTiles(saved.path[i - 1], index)))
      ? saved.path : empty.path
    const selection = Array.isArray(saved.selection) && saved.selection.length === SIZE
      && saved.selection.every((column) => column === null || (Number.isInteger(column) && column >= 0 && column < SIZE))
      && new Set(saved.selection.filter((column) => column !== null)).size === saved.selection.filter((column) => column !== null).length
      ? saved.selection : empty.selection
    return { date: saved.date, progress: { solvedClues, path, selection } }
  } catch {
    return null
  }
}

export function restoreMiniGameProgress(date) {
  const saved = readMiniGameProgress()
  return saved?.date === date ? saved.progress : emptyProgress()
}

export function saveMiniGameProgress(date, progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...progress, date }))
  } catch {
    // Mini-games still work for this visit if storage is unavailable.
  }
}
