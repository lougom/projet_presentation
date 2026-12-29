// Les 16 rayons du catalogue : clé anglaise de l'API (subcategory), nom affiché, couleur de fond et picto.
export type Rayon = {
  key: string
  name: string
  tint: string
  icon: string
}

const icons = {
  bread: 'M5 11c0-3 3-5 7-5s7 2 7 5c0 1-1 2-2 2v5H7v-5c-1 0-2-1-2-2zM10 13v3M14 13v3',
  milk: 'M9 3h6M9 3v3l-2 3v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9l-2-3V3M7 13h10',
  fruit: 'M12 7c-4-2-8 1-7 6s4 8 7 7c3 1 6-2 7-7s-3-8-7-6zM12 7c0-2 1-4 3-4',
  fish: 'M3 12c3-4 7-6 11-6 3 0 5 2 7 6-2 4-4 6-7 6-4 0-8-2-11-6zM3 12l-1-3M3 12l-1 3M16 10.5v.01',
  snow: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5',
  jar: 'M8 3h8v3H8zM7 6h10a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a1 1 0 0 1 1-1zM6 12h12',
  candy: 'M8 8l8 8M7.5 12.5a3.5 3.5 0 0 1 5-5l4 4a3.5 3.5 0 0 1-5 5zM8 8L4 6l2 4M16 16l4 2-2-4',
  bottle: 'M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3zM8 13h8',
  glass: 'M6 4h12l-1.5 15a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2zM6.5 9h11M14 4l2-2',
  sponge: 'M4 9h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 13h16M8 6l1-3M12 6V3M16 6l-1-3',
  roll: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7M7 4a3 8 0 0 0 0 16M7 4a3 8 0 0 1 0 16',
  drop: 'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z',
  soap: 'M5 10h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 10V7h6v3M15 4a1.5 1.5 0 1 0 0 .01',
  tooth: 'M7 4c-2 0-3 2-3 4 0 3 1 5 2 8 .5 2 1 4 2 4s1.5-3 2-5c.4-1 1.6-1 2 0 .5 2 1 5 2 5s1.5-2 2-4c1-3 2-5 2-8 0-2-1-4-3-4-2 0-3 1-5 1S9 4 7 4z',
  baby: 'M12 4a4 4 0 0 1 4 4v2a4 4 0 0 1-8 0V8a4 4 0 0 1 4-4zM6 21c0-4 3-6 6-6s6 2 6 6M10 9h.01M14 9h.01',
  paw: 'M12 13c-3 0-5 3-5 5a2 2 0 0 0 2 2c1 0 2-1 3-1s2 1 3 1a2 2 0 0 0 2-2c0-2-2-5-5-5zM7 10a2 2 0 1 0 0-.1M17 10a2 2 0 1 0 0-.1M10 6a2 2 0 1 0 0-.1M14 6a2 2 0 1 0 0-.1',
  all: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
}

export const RAYONS: Rayon[] = [
  { key: 'Bakery', name: 'Boulangerie', tint: '#F6E4D8', icon: icons.bread },
  { key: 'Dairy & Eggs', name: 'Crèmerie', tint: '#E8EEF6', icon: icons.milk },
  { key: 'Fruits & Vegetables', name: 'Fruits et légumes', tint: '#E3EEDC', icon: icons.fruit },
  { key: 'Meat & Fish', name: 'Viandes et poissons', tint: '#F8E1DC', icon: icons.fish },
  { key: 'Frozen', name: 'Surgelés', tint: '#E4F0F5', icon: icons.snow },
  { key: 'Pantry', name: 'Épicerie', tint: '#FFF1CC', icon: icons.jar },
  { key: 'Snacks & Sweets', name: 'Biscuits et confiseries', tint: '#F9E6D0', icon: icons.candy },
  { key: 'Water & Soft Drinks', name: 'Eaux et sodas', tint: '#E1EEF3', icon: icons.bottle },
  { key: 'Juices & Smoothies', name: 'Jus et smoothies', tint: '#FCEBD3', icon: icons.glass },
  { key: 'Cleaning', name: 'Entretien', tint: '#E6F1EE', icon: icons.sponge },
  { key: 'Paper & Kitchen', name: 'Papier et cuisine', tint: '#EFE8DD', icon: icons.roll },
  { key: 'Hair & Body', name: 'Cheveux et corps', tint: '#EDE6F4', icon: icons.drop },
  { key: 'Hygiene', name: 'Hygiène', tint: '#E6EEF0', icon: icons.soap },
  { key: 'Oral Care', name: 'Soin dentaire', tint: '#E9F2F7', icon: icons.tooth },
  { key: 'Baby', name: 'Bébé', tint: '#FBE9EE', icon: icons.baby },
  { key: 'Pet', name: 'Animaux', tint: '#F4E6EE', icon: icons.paw },
]

export const ALL_ICON = icons.all

export const rayonByKey = (key: string | null) => RAYONS.find((rayon) => rayon.key === key)

export const rayonByName = (name: string) => RAYONS.find((rayon) => rayon.name === name)
