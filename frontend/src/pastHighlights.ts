/**
 * Real past events shown in the landing-page hero, with photos from
 * Wikimedia Commons (free to reuse with credit). These are always shown,
 * so the hero never looks empty, even when the API is off.
 *
 * Photos are loaded straight from Commons. If one fails to load, the card
 * falls back to the patterned cover for its category.
 * To swap a photo, change `file` to another Commons file name.
 */
export interface PastHighlight {
  title: string;
  place: string;
  when: string;
  category: string; // used for the fallback cover
  file: string; // exact Wikimedia Commons file name
}

export const PAST_HIGHLIGHTS: PastHighlight[] = [
  {
    title: "Calabar Carnival",
    place: "Calabar, Cross River",
    when: "Dec 2016",
    category: "community",
    file: "Calabar_carnival_Dec_2016...2.jpg",
  },
  {
    title: "Felabration",
    place: "New Afrika Shrine, Ikeja",
    when: "Lagos",
    category: "music",
    file: "O3A2053-2.jpg",
  },
  {
    title: "Kano Durbar Festival",
    place: "Kano",
    when: "Hawan Daushe",
    category: "arts",
    file: "Global_Hausa_Culture.jpg",
  },
];

/** Image URL (Commons resizes it for us) and the photo's page, which lists the photographer and licence. */
export const commonsImage = (file: string, width = 640) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
export const commonsPage = (file: string) =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`;
