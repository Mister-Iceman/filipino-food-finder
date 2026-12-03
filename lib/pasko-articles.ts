import type { FoodArtKey } from '@/app/components/pasko/ChristmasArt'

// Christmas food stories that live under /pasko/<slug>/. Written for
// Filipino Food Near Me; the art on each one is our own SVG.

export type PaskoArticle = {
  slug: string
  title: string
  description: string
  kicker: string
  art: FoodArtKey
  readMinutes: number
  sections: { heading?: string; paragraphs: string[] }[]
  related: { label: string; href: string }[]
}

export const PASKO_ARTICLES: PaskoArticle[] = [
  {
    slug: 'noche-buena-table',
    title: 'The Noche Buena Table: What Filipino Families Eat on Christmas Eve',
    description:
      'Hamon, queso de bola, lechon, pancit, fruit salad and more: a guide to the dishes on a Filipino Noche Buena table, and where to find them in the U.S.',
    kicker: 'Noche Buena',
    art: 'hamon',
    readMinutes: 5,
    sections: [
      {
        paragraphs: [
          'Noche Buena is the Christmas Eve feast. In the Philippines families traditionally sit down to it close to midnight, often after the Misa de Gallo, the last of the Simbang Gabi masses. Many Filipino-American households keep the same rhythm, even if the mass is earlier in the evening.',
          'The name comes from Spanish, "good night," and so does part of the menu. Over time the table became distinctly Filipino: sweet, salty and abundant, with something for every lola, tito and pamangkin who walks through the door.',
        ],
      },
      {
        heading: 'Hamon',
        paragraphs: [
          'The Christmas ham is the centerpiece for many families. Filipino-style hamon is cured, then glazed until it is sticky and sweet, often with pineapple juice and brown sugar. It is sliced thin and eaten with pandesal or rice.',
        ],
      },
      {
        heading: 'Queso de bola',
        paragraphs: [
          'The round cheese in red wax is Edam, called queso de bola, "ball of cheese." It shows up in Filipino groceries every December and is eaten in slices next to the ham. Leftovers go into ensaymada, pasta and even ice cream.',
        ],
      },
      {
        heading: 'Lechon',
        paragraphs: [
          'Whole roast pig with crackling skin is the dish of celebration across the islands. For Noche Buena, many families order a whole lechon or lechon belly from a Filipino restaurant or caterer. Holiday slots fill early, so order in late November or the first week of December.',
        ],
      },
      {
        heading: 'Pancit and Filipino spaghetti',
        paragraphs: [
          'Pancit is on the table at nearly every Filipino celebration because long noodles stand for long life. Next to it you will often find Filipino-style spaghetti: a sweet tomato sauce with sliced hot dogs and a heavy layer of grated cheese, a favorite with the kids.',
        ],
      },
      {
        heading: 'Something sweet',
        paragraphs: [
          'Dessert is usually more than one dish. Fruit salad made with canned fruit cocktail, cream and condensed milk is a holiday classic. Leche flan, ube halaya and the rice cakes called kakanin round out the table, along with a pot of tsokolate, thick hot chocolate made from tablea.',
        ],
      },
      {
        heading: 'Building your own Noche Buena in the U.S.',
        paragraphs: [
          'Filipino grocery stores carry queso de bola, hamon, fruit cocktail and tablea through December. Filipino bakeries take orders for ensaymada, bibingka and party trays, and many restaurants sell pancit and lumpia by the tray. Call ahead, because the week before Christmas is the busiest of the year.',
        ],
      },
    ],
    related: [
      { label: 'The story behind lechon', href: '/cultural-knowledge-base/story-behind-lechon-king-of-filipino-feasts/' },
      { label: 'The long life of pancit', href: '/cultural-knowledge-base/long-life-of-pancit-filipino-noodle-culture/' },
      { label: 'Find Filipino grocery stores', href: '/grocery-stores/' },
      { label: 'Find lechon near you', href: '/pasko/#lechon' },
    ],
  },
  {
    slug: 'bibingka-puto-bumbong-simbang-gabi',
    title: 'Bibingka and Puto Bumbong: The Taste of Simbang Gabi',
    description:
      'Why bibingka and puto bumbong are the snacks of Simbang Gabi, how they are made, and where to find them at Filipino bakeries in the U.S.',
    kicker: 'Simbang Gabi',
    art: 'bibingka',
    readMinutes: 4,
    sections: [
      {
        paragraphs: [
          'Simbang Gabi is the novena of nine masses held from December 16 to 24. In the Philippines they are dawn masses, and for generations the walk out of church has smelled of banana leaves and toasted coconut. Vendors set up right outside the churchyard selling two treats: bibingka and puto bumbong.',
          'In the U.S. many parishes hold Simbang Gabi in the evening, and plenty of them still serve bibingka and puto bumbong afterward in the parish hall.',
        ],
      },
      {
        heading: 'Bibingka',
        paragraphs: [
          'Bibingka is a rice cake baked in a clay pot lined with banana leaves. Traditionally it cooks with hot coals both underneath and on top, which gives it a lightly charred, smoky edge. It is topped with salted egg, kesong puti (white cheese), butter, sugar and grated coconut, and eaten warm.',
          'Many Filipino bakeries in the U.S. bake bibingka in an oven instead of over coals. The banana leaf and the toppings are what make it taste like Christmas.',
        ],
      },
      {
        heading: 'Puto bumbong',
        paragraphs: [
          'Puto bumbong gets its name from the bamboo tubes, bumbong, it is steamed in. The purple color traditionally comes from pirurutong, an heirloom purple sticky rice. It is pushed out of the bamboo onto a banana leaf, then spread with butter or margarine and topped with muscovado sugar and grated coconut.',
          'Because pirurutong is hard to find abroad, many U.S. versions use glutinous rice with ube for the color. It is still the snack Filipinos look for after mass.',
        ],
      },
      {
        heading: 'Where to find them',
        paragraphs: [
          'Ask your local Filipino bakery whether they make bibingka or puto bumbong for the holidays. Some only make them from mid-December, and some take orders ahead. Parishes that hold Simbang Gabi often sell them too, so check the Simbang Gabi listings on Filipino Events Near Me.',
        ],
      },
    ],
    related: [
      { label: 'Bibingka near you', href: '/dishes/bibingka/' },
      { label: 'Beyond ube: Filipino desserts and kakanin', href: '/cultural-knowledge-base/filipino-sweet-tooth-desserts-bakery/' },
      { label: 'Simbang Gabi masses near you', href: 'https://www.filipinoeventsnearme.org/pasko' },
      { label: 'Filipino bakeries near you', href: '/pasko/#bakeries' },
    ],
  },
  {
    slug: 'media-noche-new-years-eve',
    title: "Media Noche: The Filipino New Year's Eve Table and the 12 Round Fruits",
    description:
      "Twelve round fruits, pancit for long life and sticky rice for good fortune: the food traditions of the Filipino Media Noche on New Year's Eve.",
    kicker: 'Media Noche',
    art: 'round-fruits',
    readMinutes: 4,
    sections: [
      {
        paragraphs: [
          "A Filipino Christmas doesn't stop on December 25. The season runs to the Feast of the Three Kings in early January, and in the middle of it comes Media Noche, the midnight feast on New Year's Eve.",
          'Where Noche Buena is about family, Media Noche is about luck. Much of the table is chosen for what it is said to bring in the new year.',
        ],
      },
      {
        heading: 'Twelve round fruits',
        paragraphs: [
          'The best-known custom is a basket or table of twelve different round fruits, one for each month. Round shapes stand for coins, so the fruits are meant to bring prosperity. Grapes, oranges, apples, melons, pomelos and longans are common picks, and Filipino grocery stores often sell ready-made fruit baskets in late December.',
        ],
      },
      {
        heading: 'Long noodles and sticky rice',
        paragraphs: [
          'Pancit comes back for long life. Sticky rice desserts such as biko and kalamay are served so that good fortune sticks with the family through the year.',
        ],
      },
      {
        heading: 'Polka dots, coins and jumping at midnight',
        paragraphs: [
          'Food is only part of it. Many families wear polka dots for more round shapes, keep coins in their pockets, and make as much noise as they can at midnight. Kids are told to jump when the clock strikes twelve so they grow taller.',
        ],
      },
      {
        heading: 'Planning your Media Noche',
        paragraphs: [
          'Order pancit and party trays early, since New Year\'s Eve is nearly as busy as Christmas for Filipino restaurants and caterers. Filipino groceries and bakeries stock kakanin, fruit and noodles through the holiday week.',
        ],
      },
    ],
    related: [
      { label: 'The long life of pancit', href: '/cultural-knowledge-base/long-life-of-pancit-filipino-noodle-culture/' },
      { label: 'Party trays and catering', href: '/pasko/#party-trays' },
      { label: 'Find Filipino grocery stores', href: '/grocery-stores/' },
    ],
  },
]

export function getPaskoArticle(slug: string) {
  return PASKO_ARTICLES.find((a) => a.slug === slug) ?? null
}
