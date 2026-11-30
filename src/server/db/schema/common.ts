import { customType } from "drizzle-orm/pg-core"

export const vector = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return "vector"
  },
  toDriver(value) {
    return `[${value.join(",")}]`
  },
  fromDriver(value) {
    if (Array.isArray(value)) {
      return value
    }

    return value.slice(1, -1).split(",").filter(Boolean).map(Number)
  },
})
