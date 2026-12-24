export type Item = {
  id: string;
  name: string;
  line: string;
  /** Price in rupees. Leave null until confirmed: the site then shows no price. */
  price: number | null;
  group: 'Waffles' | 'Cakes' | 'Small plates';
};

export const menu: Item[] = [
  { id: 'classic', name: 'Classic Waffle', line: 'Golden waffle, vanilla ice cream, strawberries and chocolate sauce.', price: null, group: 'Waffles' },
  { id: 'biscuit', name: 'Biscuit Waffle', line: 'A dark, crunchy square with melted chocolate in every pocket.', price: null, group: 'Waffles' },
  { id: 'waffle', name: 'Waffle', line: 'Folded, dipped in chocolate and striped with white and dark.', price: null, group: 'Waffles' },
  { id: 'stick', name: 'Waffle Stick', line: 'Waffle on a stick, dipped in chocolate. One hand is enough.', price: null, group: 'Waffles' },
  { id: 'sandwich', name: 'Sandwich Waffle', line: 'Two waffle wedges packed with cream, one corner dipped.', price: null, group: 'Waffles' },
  { id: 'waffle-cake', name: 'Waffle Cake', line: 'Stacked round waffles under a web of glossy chocolate.', price: null, group: 'Cakes' },
  { id: 'dora', name: 'Dora Cake', line: 'Two soft pancakes with a thick chocolate middle.', price: null, group: 'Cakes' },
  { id: 'bowl', name: 'Bowl Cake', line: 'Cake, cream, chocolate chunks and nuts. Bring a spoon.', price: null, group: 'Cakes' },
  { id: 'pancakes', name: 'Mini Pancakes', line: 'A heap of little pancakes under two kinds of chocolate.', price: null, group: 'Small plates' },
  { id: 'fries', name: 'French Fries', line: 'Hot, salted and crisp, for when you need a break from sweet.', price: null, group: 'Small plates' },
];

export const groups = [
  { name: 'Waffles', line: 'Pressed on the iron, finished with chocolate.' },
  { name: 'Cakes', line: 'Layered, filled and made to share.' },
  { name: 'Small plates', line: 'Little bites, sweet and salty.' },
] as const;
