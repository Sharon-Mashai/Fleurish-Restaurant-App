export interface MenuExtra {
  id: string;
  name: string;
  price: string;
}

const chips: MenuExtra = { id: "chips", name: "Chips", price: "25.00" };
const sideSalad: MenuExtra = {
  id: "side-salad",
  name: "Side salad",
  price: "30.00",
};
const extraBun: MenuExtra = {
  id: "extra-bun",
  name: "Extra bun",
  price: "15.00",
};
const coldDrink: MenuExtra = {
  id: "cold-drink",
  name: "Cold drink (300–330 ml)",
  price: "25.00",
};

export const getMenuExtras = (categoryName: string): MenuExtra[] => {
  if (categoryName === "Beverages") return [];

  const extras = [coldDrink];

  if (categoryName === "Burgers & Sandwiches") {
    extras.unshift(chips, sideSalad, extraBun);
  } else if (categoryName === "Main Courses") {
    extras.unshift(chips, sideSalad);
  }

  return extras;
};

export const resolveMenuExtras = (
  categoryName: string,
  selectedIds: string[],
): MenuExtra[] => {
  if (new Set(selectedIds).size !== selectedIds.length) {
    throw new Error("INVALID_EXTRAS_SELECTION");
  }

  const availableExtras = getMenuExtras(categoryName);
  const availableIds = new Set(availableExtras.map((extra) => extra.id));

  if (selectedIds.some((id) => !availableIds.has(id))) {
    throw new Error("INVALID_EXTRAS_SELECTION");
  }

  return selectedIds.map(
    (id) => availableExtras.find((extra) => extra.id === id)!,
  );
};
