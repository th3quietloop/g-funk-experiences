import credits from './credits.json'
export const chapters = [
  { id: 'the-funk-came-first', title: 'The funk came first', section: 'Roots', era: '1970s–1982' },
  { id: 'many-hands-one-sound', title: 'Many hands, one sound', section: 'The builders', era: '1988–1992' },
  { id: 'the-world-rode-along', title: 'The world rode along', section: 'Worldwide', era: '1992–1996' },
  { id: 'low-and-slow', title: 'Low and slow', section: 'The look', era: 'Los Angeles' },
  { id: 'the-funk-never-left', title: 'The funk never left', section: 'Legacy', era: '1999–Today' },
  { id: 'in-their-words', title: 'In their words', section: 'The fans', era: 'Closing' },
]
export type Album = {
  id: string
  title: string
  artist: string
  year: number
  label: string
  crew: string
  cut: string
  cue: string
}
function album(
  id: keyof typeof credits,
  artist: string,
  title: string,
  year: number,
  label: string,
  crew: string,
  cut: string,
  cue: string,
): Album {
  return { id, artist, title, year, label, crew, cut, cue }
}
export const records = [
  album(
    'hustlers',
    'Above the Law',
    'Livin’ Like Hustlers',
    1990,
    'Ruthless',
    'Cold 187um, KMG, Go Mack, DJ Total K-Oss, Dr. Dre',
    'Murder Rap',
    'Compare the siren with the high synth on “Nuthin’ but a G Thang.”',
  ),
  album(
    'chronic',
    'Dr. Dre',
    'The Chronic',
    1992,
    'Death Row',
    'Snoop Doggy Dogg, Colin Wolfe, Nate Dogg, The Lady of Rage, Kurupt, Daz Dillinger, RBX, The D.O.C., Warren g, Chris “The Glove” Taylor',
    'Let Me Ride',
    'Follow the high synth line. It drops out just long enough to let the chorus fill the space.',
  ),
  album(
    'doggystyle',
    'Snoop Doggy Dogg',
    'Doggystyle',
    1993,
    'Death Row',
    'Dr. Dre, Tha Dogg Pound, The Lady of Rage, Nate Dogg, Warren g, The D.O.C.',
    'Gin and Juice',
    'Listen for how late Snoop lands a syllable without losing the beat.',
  ),
  album(
    'regulate',
    'Warren g',
    'Regulate… g funk Era',
    1994,
    'Violator / Def Jam',
    'Nate Dogg, The Twinz, The Dove Shack, Warren g',
    'Regulate',
    'Warren raps his side of the story. Nate sings the other.',
  ),
  album(
    'safe',
    'DJ Quik',
    'Safe + Sound',
    1995,
    'Profile Records',
    'DJ Quik, 2nd II None, AMG, Hi-C',
    'Dollaz + Sense',
    'Hear how much space Quik leaves between the bass notes and the handclaps.',
  ),
  album(
    'food',
    'Tha Dogg Pound',
    'Dogg Food',
    1995,
    'Death Row',
    'Daz Dillinger, Kurupt, Soopafly, Snoop Doggy Dogg, Nate Dogg',
    'New York, New York',
    'Count the different voices that answer Kurupt between lines.',
  ),
  album(
    'cali',
    '2Pac',
    'California Love',
    1995,
    'Death Row / Interscope',
    'Dr. Dre, Roger Troutman, 2Pac',
    'California Love',
    'Troutman shapes a live signal with his mouth. The talk box turns a keyboard line into a hook.',
  ),
  album(
    'eyez',
    '2Pac',
    'All Eyez on Me',
    1996,
    'Death Row / Interscope',
    'Johnny J, Daz Dillinger, Dr. Dre, DJ Quik, K-Ci & JoJo, Snoop Doggy Dogg',
    '2 of Amerikaz Most Wanted',
    'Listen to Snoop and 2Pac trade lines over Daz Dillinger’s beat.',
  ),
  album(
    'name',
    'DJ Quik',
    'Quik Is the Name',
    1991,
    'Profile Records',
    'DJ Quik, 2nd II None, AMG, Hi-C',
    'Tonite',
    'Start with the bass. Quik builds the party around the rolling pulse of a Kleeer record.',
  ),
  album(
    'black',
    'Above the Law',
    'Black Mafia Life',
    1993,
    'Ruthless',
    'Cold 187um, KMG, DJ Total K-Oss, Go Mack, 2Pac, Money-B',
    'Call It What U Want',
    'The single came out in 1992. You can hear the name of the sound in the record itself.',
  ),
  album(
    '2001',
    'Dr. Dre',
    '2001',
    1999,
    'Aftermath / Interscope',
    'Mel-Man, Scott Storch, Snoop Dogg, Eminem, Nate Dogg, Xzibit',
    'Still D.R.E.',
    'Scott Storch plays a short piano figure. See if you can still follow it under the verses.',
  ),
  album(
    'doc',
    'The Game',
    'The Documentary',
    2005,
    'Aftermath / G-Unit',
    'Dr. Dre, 50 Cent, Cool & Dre, Just Blaze',
    'Hate It or Love It',
    'A soul loop carries two voices from opposite coasts.',
  ),
  album(
    'kendrick',
    'Kendrick Lamar',
    'good kid, m.A.A.d city',
    2012,
    'Top Dawg / Aftermath',
    'Dr. Dre, MC Eiht, Jay Rock, Sounwave, Terrace Martin',
    'm.A.A.d city',
    'When the beat turns, Compton’s MC Eiht steps into Kendrick’s story.',
  ),
  album(
    'seven',
    '7 Days of Funk',
    '7 Days of Funk',
    2013,
    'Stones Throw',
    'Dām-Funk, Snoopzilla, Kurupt, Bootsy Collins',
    'Faden Away',
    'Snoop sings under the name Snoopzilla. Dām-Funk gives the keys room to answer.',
  ),
  album(
    'brazy',
    'YG',
    'Still Brazy',
    2016,
    'Def Jam',
    'YG, Terrace Martin, DJ Swish, Kamaiyah, Drake',
    'Twist My Fingaz',
    'Catch the little keyboard replies to YG’s voice on this Terrace Martin production.',
  ),
  album(
    'victory',
    'Nipsey Hussle',
    'Victory Lap',
    2018,
    'All Money In / Atlantic',
    'Nipsey Hussle, YG, Kendrick Lamar, DJ Khalil',
    'Last Time That I Checc’d',
    'Hear how YG picks up the rhythm of Nipsey’s last line.',
  ),
]
export const record = (id: string) => records.find((a) => a.id === id)!
export const credit = (id: string) => credits[id as keyof typeof credits]
export const cover = (id: string) => '/records/' + id + '.webp'
export const years = ['All', '1990', '1991', '1992', '1993', '1994', '1995', '1996', 'Later']
export const notes = [
  '',
  'Above the Law debuts on Ruthless with Livin’ Like Hustlers.',
  'DJ Quik brings the sound of a Compton house party to Profile Records.',
  'December 15. Dr. Dre releases The Chronic, later added to the National Recording Registry.',
  'Above the Law opens the year with Black Mafia Life. Snoop closes it with Doggystyle.',
  '“Regulate” travels from the Above the Rim soundtrack to Warren g’s debut album.',
  'Quik and Tha Dogg Pound release albums. Roger Troutman closes the year on “California Love.”',
  'Johnny J and Daz Dillinger both produce tracks on 2Pac’s double album.',
  'Dre’s 2001 opens this run. It ends in Crenshaw with Nipsey Hussle’s Victory Lap.',
]
export const bibliography = {
  hay: [
    'Pitchfork',
    'Warren g and the record bin in Carson',
    'https://pitchfork.com/features/rolling-on-dubs/9413-warren-gs-regulate-g-funk-era/',
  ],
  pfunk: [
    'Recording Arts Canada',
    'The samples behind “Let Me Ride”',
    'https://recordingarts.com/record/sampled-by-dr-dre/',
  ],
  roger: [
    'Los Angeles Times',
    'Inside the “California Love” sessions',
    'https://www.latimes.com/local/la-me-dre23sep23-story.html',
  ],
  warren: [
    'GRAMMY.com',
    'Warren g on the making of “Regulate”',
    'https://www.grammy.com/news/warren-g-interview-regulate-g-funk-era-nate-dogg-30th-anniversary/',
  ],
  quik: [
    'NPR / WBAA',
    'DJ Quik remembers Roger Troutman',
    'https://www.wbaa.org/science-medicine/2015-01-30/dj-quik-flamboyant-every-now-and-then',
  ],
  cold: [
    'AllHipHop',
    'Cold 187um on the origins of the sound',
    'https://allhiphop.com/features/on-the-record-and-above-the-law-with-cold187um/',
  ],
  wolfe: [
    'DubCNN',
    'The Chronic sessions with Colin Wolfe',
    'https://www.dubcnn.com/2018/09/26/colin-wolfe-interview-september-2018/',
  ],
  loc: [
    'Library of Congress',
    'National Recording Registry • The Chronic',
    'https://www.loc.gov/static/programs/national-recording-preservation-board/documents/the-chronic.pdf',
  ],
  look: [
    'Smithsonian NMAAHC',
    'Lowriders on Crenshaw Boulevard',
    'https://nmaahc.si.edu/explore/stories/lowriders',
  ],
  map: [
    'USGS',
    'The National Map • US Topo',
    'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer',
  ],
  legacy: [
    'GRAMMY.com',
    'A guide to Southern California hip-hop',
    'https://www.grammy.com/news/guide-to-southern-california-hip-hop-major-releases-artists-labels-history-playlist/',
  ],
  show: [
    'Los Angeles Times',
    'The 2022 halftime show in Inglewood',
    'https://www.latimes.com/entertainment-arts/music/story/2022-02-13/super-bowl-2022-halftime-show-dr-dre-kendrick-lamar',
  ],
  yg: [
    'Pitchfork',
    'The production on Still Brazy',
    'https://pitchfork.com/reviews/albums/21988-yg-still-brazy/',
  ],
  terrace: [
    'NPR / WNYC',
    'Terrace Martin on funk',
    'https://wnyc.org/story/terrace-martin-everything-got-a-little-bit-of-funk-in-it/',
  ],
  mustard: [
    'Universal Music Group',
    'No Reason • production credits',
    'https://www.youtube.com/watch?v=A06O1W-gPfE',
  ],
  origin: [
    'Original museum',
    'Exhibits and fan excerpts',
    'https://claude.ai/artifact/Jg6GbfwnmmsqZULrsfM9MX',
  ],
}
export const sources: (keyof typeof bibliography)[][] = [
  ['hay', 'pfunk', 'roger', 'warren', 'quik'],
  ['cold', 'wolfe', 'hay', 'quik', 'loc'],
  ['loc', 'warren', 'legacy'],
  ['look', 'map', 'legacy'],
  ['terrace', 'yg', 'show', 'legacy'],
  ['origin', 'warren', 'show'],
]
export const places = [
  {
    name: 'Long Beach',
    x: 40.5,
    y: 73.5,
    album: 'regulate',
    story:
      'Warren g, Nate Dogg and Snoop grew up here. Together they recorded as 213, after the old area code.',
  },
  {
    name: 'Compton',
    x: 37.7,
    y: 54.7,
    album: 'name',
    story:
      'Dr. Dre came up through N.W.A. Across town, DJ Quik was building his own sound on homemade tapes.',
  },
  {
    name: 'Crenshaw',
    x: 26.8,
    y: 35.7,
    album: 'victory',
    story:
      'Sunday cruises made the boulevard a gathering place. Nipsey Hussle later opened his Marathon store at Crenshaw and Slauson.',
  },
  {
    name: 'Pomona',
    x: 82.1,
    y: 30,
    album: 'black',
    story:
      'Home to Above the Law. Here, Cold 187um worked out how to bring Parliament’s long grooves into hip-hop.',
  },
]
export const artists = [
  [
    'law',
    'Above the Law',
    'Pomona',
    'The group put the name on wax with “Call It What U Want” in 1992.',
    'black',
  ],
  [
    'cold',
    'Cold 187um',
    'Producer',
    'Gregory Hutchison looked to Parliament while producing for Above the Law.',
    'hustlers',
  ],
  [
    'dre',
    'Dr. Dre',
    'Producer / MC',
    'Dre paired samples with live musicians. On The Chronic the bass and keys could change under each voice.',
    'chronic',
  ],
  [
    'warren',
    'Warren g',
    'Producer / MC',
    'A stack of records, an MPC60 and a turntable were enough for Warren to sketch out “Regulate.”',
    'regulate',
  ],
  ['quik', 'DJ Quik', 'Producer / MC', 'Pick out the bass and clipped drums on “Tonite.”', 'name'],
  [
    'colin',
    'Colin Wolfe',
    'Bass / keys',
    'Wolfe helped build tracks with Dre, moving between electric bass and a Moog.',
    'chronic',
  ],
  [
    'snoop',
    'Snoop Dogg',
    'MC',
    'Snoop stretched a phrase across the beat and made the space before his next line part of the hook.',
    'doggystyle',
  ],
  [
    'nate',
    'Nate Dogg',
    'Singer',
    'He could sing a story in a few bars. Hear him trade scenes with Warren g on “Regulate.”',
    'regulate',
  ],
  [
    'daz',
    'Daz Dillinger',
    'Producer / MC',
    'Half of Tha Dogg Pound with Kurupt, Daz took the lead on production for Dogg Food.',
    'food',
  ],
  [
    'glove',
    'Chris “The Glove” Taylor',
    'DJ / engineer',
    'A DJ and studio collaborator whose work on drums and mixes helped shape The Chronic.',
    'chronic',
  ],
  [
    'cat',
    'Battlecat',
    'Producer',
    'The L.A. producer brought his keyboard touch to Domino’s “Getto Jam.”',
    '',
    'Domino Getto Jam',
  ],
  [
    'johnny',
    'Johnny J',
    'Producer',
    'Johnny J produced “How Do U Want It” and many more tracks on 2Pac’s double album.',
    'eyez',
  ],
  [
    'mel',
    'Mel-Man',
    'Producer',
    'Mel-Man co-produced 2001 with Dr. Dre. Listen for the space between the piano notes on “Still D.R.E.”',
    '2001',
  ],
].map(([id, name, role, bio, album, song]) => ({ id, name, role, bio, album, song }))
