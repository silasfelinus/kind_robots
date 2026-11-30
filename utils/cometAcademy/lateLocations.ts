import type { SiteId } from './cityMap'
import type { CityEvent } from './districtEncounters'

const help = { influence: 2, danger: -1, trust: 2 }
const exploit = { influence: -2, danger: 1, trust: -2 }

export type LateLocation = { card: CityEvent; art: string }

export const LATE_LOCATIONS: Partial<Record<SiteId, LateLocation>> = {
  'academy-roof': {
    card: {
      title: 'The Rooftop Signal Brigade',
      location: 'Academy Roof',
      scene:
        "The roof repairs are finished, but a radio operator discovers the shield tower can drown out the janitor's emergency whistle. The gardeners have built a relay from old copper watering pipes. An academy prefect wants the only transmitter locked in their office.",
      options: [
        {
          id: 'late-academy-roof-relay',
          label: 'Give the gardeners a shared emergency frequency',
          text: 'The gardeners and night staff test the new frequency from opposite stairwells. Their signal reaches the harbor, and both crews keep a copy of the channel schedule.',
          ...help,
        },
        {
          id: 'late-academy-roof-monopoly',
          label: 'Reserve the frequency for your own patrol',
          text: 'The prefect hands you the transmitter in a velvet case. The next rooftop alarm goes unheard by the people who know where the stairs are weakest.',
          ...exploit,
        },
      ],
    },
    art: 'An academy rooftop at sunset with repaired steel beams, tomato pots, a copper pipe antenna, a gardener in overalls holding a portable radio and a uniformed adult prefect beside a locked equipment case. Amber sunlight on glass towers.',
  },
  'theater-wing': {
    card: {
      title: 'The Unpaid Dress Rehearsal',
      location: 'Theater Wing',
      scene:
        'The dancers have found a way to divert the ballroom surveillance relay into a stage-light control board. The stagehands ask for a rehearsal with the public exits open; a producer wants to sell a private performance of the diversion to security contractors.',
      options: [
        {
          id: 'late-theater-wing-rehearse',
          label: 'Run an open evacuation rehearsal',
          text: 'Stagehands and dancers practice each exit with the house lights on. They print a new exit map and tape it to every backstage door before the evening show.',
          ...help,
        },
        {
          id: 'late-theater-wing-license',
          label: 'Sell the diversion to the security contractor',
          text: 'The contractor pays for exclusive use of the control board. The stagehands discover their exit map has been replaced with a reserved-seating plan.',
          ...exploit,
        },
      ],
    },
    art: 'A theater rehearsal room with amber stage lights, adult dancers in rehearsal clothing pointing to two open exit doors, a stage technician operating a mixing board connected to a silver relay, and a producer holding a contract.',
  },
  'archive-stacks': {
    card: {
      title: 'A Name on Every Chair',
      location: 'Archive Stacks',
      scene:
        'A volunteer archivist carries twelve blank graduation chair cards to the registrar. The erased students want their achievements entered before the ceremony; the instructor offers to restore only the names that agree to withdraw their complaints.',
      options: [
        {
          id: 'late-archive-stacks-record',
          label: 'Publish the complete graduation register',
          text: 'The registrar stamps every entry in front of the volunteers. The twelve students carry identical signed copies home and can appeal any further change together.',
          ...help,
        },
        {
          id: 'late-archive-stacks-seal',
          label: 'Accept a private correction for favored students',
          text: 'The instructor seals selected records in an office safe. The other students arrive at rehearsal and find their names absent from the seating chart again.',
          ...exploit,
        },
      ],
    },
    art: 'An archive reading room with tall shelves, an older registrar pressing a stamp onto a bound graduation register, twelve cream cards spread on a desk, several adult students holding duplicate papers, and a closed metal safe in the corner.',
  },
  'transit-lab': {
    card: {
      title: 'The Return Ticket',
      location: 'Academy Transit Lab',
      scene:
        'The repaired transit machine can now reverse a short journey through the shield barrier. A technician proposes a public return service for stranded residents. A prom sponsor asks to reserve the device for a luxury shuttle and its paying passengers.',
      options: [
        {
          id: 'late-transit-lab-return',
          label: 'Test a return journey with the stranded residents',
          text: 'The technician guides three residents through the barrier and safely back to the laboratory. They mark the safe timing window on a chart that the city transit crews can copy.',
          ...help,
        },
        {
          id: 'late-transit-lab-reserve',
          label: 'Reserve the machine for the sponsor shuttle',
          text: 'The sponsor sends a glossy shuttle through the barrier and books the next hundred trips. The residents wait beside the laboratory doors holding their original tickets.',
          ...exploit,
        },
      ],
    },
    art: 'A brightly lit academy laboratory with a circular violet portal, a technician holding a timing chart, three adult commuters carrying paper tickets, and a polished white shuttle parked beside a steel platform.',
  },
  'student-commons': {
    card: {
      title: 'The Last Tray Before Prom',
      location: 'Student Commons',
      scene:
        'The student kitchen finally has full shelves. Its volunteers discover the prom contract diverts the last delivery to a rooftop reception. They ask the academy to let the neighborhood share the meal before the shield grid closes the streets.',
      options: [
        {
          id: 'late-student-commons-share',
          label: 'Set a common table for students and neighbors',
          text: 'The volunteers stretch the tables across the courtyard and feed the night crew before its shift. A neighbor arrives with a crate of fresh fruit for the remaining students.',
          ...help,
        },
        {
          id: 'late-student-commons-redirect',
          label: 'Send the delivery to the exclusive reception',
          text: "The rooftop reception serves a lavish dinner while the kitchen closes early. The volunteers pack dry crackers for the night shift and erase the next day's menu.",
          ...exploit,
        },
      ],
    },
    art: 'A sunny student courtyard with long tables of bread and fruit, adult students and uniformed night workers carrying trays, a volunteer unloading a wooden fruit crate, and a catering trolley waiting by a staircase.',
  },
  'engineering-workshop': {
    card: {
      title: 'The Keys to the Rescue Suits',
      location: 'Engineering Workshop',
      scene:
        'A workshop apprentice has replaced the remote shutdown chips with mechanical release handles. A faculty buyer offers to fund the upgrade only if every handle responds to a single master key held at the prom command post.',
      options: [
        {
          id: 'late-engineering-workshop-distributed',
          label: 'Teach every wearer to service their own release',
          text: 'The apprentices run a public repair lesson, then hand each wearer a labeled spare handle. A stalled suit can now be opened by the person standing beside it.',
          ...help,
        },
        {
          id: 'late-engineering-workshop-master',
          label: 'Sell the master-key design to the command post',
          text: 'The buyer installs a polished central lock on the workshop wall. The apprentices must phone headquarters before a trapped wearer can open a jammed suit.',
          ...exploit,
        },
      ],
    },
    art: 'A steel workshop with adult apprentices kneeling beside open rescue armor, brass release handles on a cloth, a mechanic showing a wearer how to open a shoulder latch, and a large central lock mounted on the wall.',
  },
  'city-grants': {
    card: {
      title: 'The Emergency Budget Hearing',
      location: 'Civic Grants Hall',
      scene:
        "Residents bring receipts for repairs to shelters built after the original grant scandal. The hall has enough emergency funding to reimburse the volunteers or pay for a ceremonial shield tower bearing the sponsor's name.",
      options: [
        {
          id: 'late-city-grants-reimburse',
          label: 'Fund the shelters in an open hearing',
          text: 'Residents read their receipts into the record and the clerk transfers the emergency money to the shelter crews. The shield tower dedication is postponed and the shelters reopen before dark.',
          ...help,
        },
        {
          id: 'late-city-grants-dedication',
          label: "Fund the sponsor's ceremonial tower",
          text: "The sponsor unveils a shining model on the clerk's desk. The residents fold their receipts into their pockets and leave with another promise of reimbursement.",
          ...exploit,
        },
      ],
    },
    art: 'A civic hearing room with a semicircle of adult residents holding invoices, a clerk at a wooden desk with an open account book, and a tall silver model of a shield tower on a presentation stand.',
  },
  'waterfront-market': {
    card: {
      title: 'The High-Water Auction',
      location: 'Waterfront Market',
      scene:
        'The vendors have built a raised market platform from donated lumber. A developer claims the only ramp as private property and plans to auction access before the prom crowds arrive. Two fishmongers are measuring a second ramp.',
      options: [
        {
          id: 'late-waterfront-market-ramp',
          label: 'Build the second ramp with the vendors',
          text: 'The vendors finish a broad ramp before the tide turns and paint its handrails blue. Emergency carts can move between the market and the harbor without paying the developer.',
          ...help,
        },
        {
          id: 'late-waterfront-market-auction',
          label: 'Take a share of the ramp auction',
          text: 'The developer sets up a velvet rope and a ticket booth at the first ramp. The fishmongers carry medicine crates over wet stairs while shoppers queue for auction wristbands.',
          ...exploit,
        },
      ],
    },
    art: 'A waterfront market above the blue harbor, wooden stalls on a raised platform, two fishmongers measuring a broad blue-railed ramp, an adult developer beside a velvet rope and a small ticket booth, orange evening light.',
  },
  'transit-union': {
    card: {
      title: 'The Timetable in Chalk',
      location: 'Transit Union Hall',
      scene:
        'The union drivers have traced a safe route around the failing shield relays. Their timetable is written on a chalkboard because the station computers still accept commands from a suspect antenna. Management demands the drivers surrender it for a premium express service.',
      options: [
        {
          id: 'late-transit-union-copy',
          label: 'Copy the evacuation timetable for every depot',
          text: 'Drivers photograph the board and send the schedule to every station. A dispatcher matches it to accessible buses, and the last shift agrees to stay until the final passengers are home.',
          ...help,
        },
        {
          id: 'late-transit-union-premium',
          label: 'Give management exclusive control of the route',
          text: 'Management announces a premium express ticket and locks the chalkboard in a meeting room. The drivers learn the accessible buses have been removed from the schedule.',
          ...exploit,
        },
      ],
    },
    art: 'A transit union hall with a large chalkboard covered in colored route lines, adult drivers in navy uniforms photographing it, an older dispatcher arranging bus tokens, and a manager holding a shiny ticket booklet.',
  },
  'neon-arcade': {
    card: {
      title: 'A Tournament for the Blackout',
      location: 'Neon Arcade',
      scene:
        "The arcade's repaired machines can simulate shield outages using an isolated local network. A tournament organizer wants players to practice evacuation routing; a data broker offers prize money for the players' real movement histories instead.",
      options: [
        {
          id: 'late-neon-arcade-practice',
          label: 'Host a public blackout drill with the players',
          text: 'The players race to guide virtual crowds toward open exits and share their best routes on paper maps. The arcade owner hands the maps to the night patrol volunteers.',
          ...help,
        },
        {
          id: 'late-neon-arcade-broker',
          label: 'Sell player histories for the tournament purse',
          text: 'The broker installs a recorder beside the tournament cabinet and doubles the purse. The winners leave carrying trophies, unaware that their real travel routes now belong to someone else.',
          ...exploit,
        },
      ],
    },
    art: 'A neon arcade at dusk with several adult gamers gathered around colorful evacuation simulation cabinets, paper route maps spread on a counter, a glowing trophy and a data broker holding a compact recording device.',
  },
  'media-spire': {
    card: {
      title: 'The Broadcast During the Dance',
      location: 'Media Spire',
      scene:
        'A technician has reserved one independent broadcast channel for emergency announcements during the prom. Two local reporters want to share it with neighborhood crews; a celebrity publicist offers a lucrative exclusive feed from the dance floor.',
      options: [
        {
          id: 'late-media-spire-air',
          label: 'Give neighborhood crews access to the channel',
          text: 'The reporters teach a dozen volunteers the call signs and test each microphone. Their emergency announcements can interrupt the music when an exit needs to open.',
          ...help,
        },
        {
          id: 'late-media-spire-exclusive',
          label: 'Sell the channel to the celebrity publicist',
          text: 'The publicist installs a glittering backdrop and an interview desk. The reporters leave with their handheld radios, and the emergency microphone is packed into storage.',
          ...exploit,
        },
      ],
    },
    art: 'A high-rise broadcast studio overlooking city lights with two adult reporters checking handheld microphones, volunteers wearing headsets, a console with glowing channel indicators, and a publicist beside a sparkling interview backdrop.',
  },
  'labor-museum': {
    card: {
      title: 'The Rescue Drill Goes Citywide',
      location: 'Labor Museum',
      scene:
        'The retired engineers receive a request from neighborhood crews for their pulley rescue diagrams. The museum director wants to lock the drawings into a paid exhibition after the prom. One engineer brings a stack of handmade copies to the sculpture courtyard.',
      options: [
        {
          id: 'late-labor-museum-teach',
          label: 'Teach the crews and distribute the diagrams',
          text: 'The engineers lead a final drill and hand the copies to the neighborhood teams. Each team practices raising a weighted beam before carrying the diagrams home.',
          ...help,
        },
        {
          id: 'late-labor-museum-lock',
          label: 'License the diagrams to the museum director',
          text: 'The director places the drawings behind glass with a price list for guided lessons. The engineers dismantle their practice rig while the neighborhood crews wait outside.',
          ...exploit,
        },
      ],
    },
    art: 'A museum sculpture courtyard with elderly engineers showing adult volunteers a rope-and-pulley rescue rig lifting a weighted beam, stacks of hand-drawn diagrams on a bench, and a museum director beside a glass display case.',
  },
}

export function lateLocationFor(
  siteId: SiteId,
  day: number,
  previousDay: number | undefined,
): LateLocation | undefined {
  return day >= 21 && previousDay && day - previousDay >= 7
    ? LATE_LOCATIONS[siteId]
    : undefined
}
