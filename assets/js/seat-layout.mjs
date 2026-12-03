export const LAB_SEATS = {
  C: ["", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "", "C16", "C15", "C14", "C13", "C12", "C11", "C10", "C9", "", "C17", "C18", "C19", "C20", "C21", "C22", "C23", "C24", "", "C32", "C31", "C30", "C29", "C28", "C27", "C26", "C25", "", "", "C33", "C34", "C35", "C36", "C37", "C38", "C39", "C48", "C47", "C46", "C45", "C44", "C43", "C42", "C41", "C40"],
  B: ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9", "B10", "", "", "", "B17", "B16", "B15", "B14", "B13", "B12", "B11", "", "", "", "B18", "B19", "B20", "B21", "B22", "B23", "B24", "", "", "", "B31", "B30", "B29", "B28", "B27", "B26", "B25"]
};

export function cameraColor(seat) {
  const number = Number(seat.slice(1));
  if (seat[0] === "C") {
    if (number >= 19 && number <= 22) return "red";
    return number <= 6 || number === 23 || number === 29 || number >= 33 ? "orange" : "green";
  }
  if (number <= 8 || [11, 20, 21, 24].includes(number)) return "red";
  return [9, 10, 12, 23, 25, 26, 27].includes(number) ? "orange" : "green";
}

export function hasAisle(seat) {
  const number = Number(seat.slice(1));
  return seat[0] === "C" ? number <= 8 || (number >= 17 && number <= 24) || (number >= 33 && number <= 39)
    : number <= 10 || (number >= 18 && number <= 24);
}
