export type Seat = {
  championId: string
  row: number
  col: number
}

type PlacedUnit = {
  championId: string
  cost: number
  carry: boolean
}

const COLS = 7

export function placeUnits(units: PlacedUnit[]): Seat[] {
  const carries = units.filter((unit) => unit.carry)
  const others = units.filter((unit) => !unit.carry)
  const seats: Seat[] = []
  seatRow(
    seats,
    others.filter((unit) => unit.cost > 0 && unit.cost <= 2),
    0,
  )
  seatRow(
    seats,
    others.filter((unit) => unit.cost <= 0 || unit.cost === 3),
    1,
  )
  seatRow(
    seats,
    [...others.filter((unit) => unit.cost >= 4), ...carries.slice(1)],
    2,
  )
  const carry = carries[0]
  if (carry) seats.push({ championId: carry.championId, row: 3, col: COLS - 1 })
  return seats
}

function seatRow(seats: Seat[], units: PlacedUnit[], row: number): void {
  const visible = units.slice(0, COLS)
  const start = Math.max(0, Math.floor((COLS - visible.length) / 2))
  for (const [index, unit] of visible.entries()) {
    seats.push({ championId: unit.championId, row, col: Math.min(COLS - 1, start + index) })
  }
}
