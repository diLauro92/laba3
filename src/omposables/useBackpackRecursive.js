export class Item {
    constructor (name = '', weight = 0, price = 0) {
        this.name = String(name)
        this.weight = Number(weight)
        this.price = Number(price)
    }
}

export class Backpack {
    constructor (maxWeight = 0) {
        this.maxWeight = Number(maxWeight)
        this.currentWeight = 0
        this.items = []
    }

    clear () {
        this.currentWeight = 0
        this.items = []
    }

    setMaxWeight (w) {
        this.maxWeight = Number(w)
    }

    setItems (items) {
        this.items = items.slice()
        this.currentWeight = this.items.reduce((s, it) => s + it.weight, 0)
    }
}

export function parseItemsFromText (text) {
    const lines = String(text ?? '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length && !l.startsWith('#'))

    const items = []

    for (const line of lines) {
        const csv = line.split(/[;,]/).map((x) => x.trim())
        let name, w, p

        if (csv.length >= 3) {
            [name, w, p] = csv
        } else {
            const parts = line.split(/\s+/)

            if (parts.length < 3) throw new Error(`Неверная строка: "${line}"`)
            name = parts[0]
            w = parts[1]
            p = parts[2]
        }

        const weight = Number(w)
        const price = Number(p)

        if (!name) throw new Error(`Пустое название: "${line}"`)
        if (!Number.isFinite(weight) || weight < 0) throw new Error(`Некорректный вес: "${line}"`)
        if (!Number.isFinite(price) || price < 0) throw new Error(`Некорректная цена: "${line}"`)

        items.push(new Item(name, weight, price))
    }

    return items
}

export function solveBackpackRecursive (items, maxWeight) {
    const n = items.length
    const W = Number(maxWeight)

    if (!Number.isFinite(W) || W < 0) throw new Error("Максимальный вес должен быть числом >= 0")

    // memo key: "i|w" -> bestValue
    const memo = new Map()

    function rec(i, wLeft) {
        if (i === n || wLeft <= 0) return 0

        const key = `${i}|${wLeft}`

        if (memo.has(key)) return memo.get(key)

        // не берём i
        const skip = rec(i + 1, wLeft)

        // берём i (если влезает)
        let take = -Infinity
        const it = items[i]

        if (it.weight <= wLeft) {
            take = it.price + rec(i + 1, wLeft - it.weight)
        }

        const best = Math.max(skip, take)

        memo.set(key, best)
        return best
    }

    const bestValue = rec(0, W)

    // восстановление выбранных предметов
    const chosen = []
    let wLeft = W

    for (let i = 0; i < n; i++) {
        if (wLeft <= 0) break

        const skip = rec(i + 1, wLeft)
        let take = -Infinity

        if (items[i].weight <= wLeft) {
            take = items[i].price + rec(i + 1, wLeft - items[i].weight)
        }

        if (take >= skip && take > -Infinity) {
            chosen.push(items[i])
            wLeft -= items[i].weight
        }
    }

    const totalWeight = chosen.reduce((s, it) => s + it.weight, 0)

    return { bestValue, chosenItems: chosen, totalWeight }
}

export function useBackpack() {
    return {
        Item,
        Backpack,
        parseItemsFromText,
        solveBackpackRecursive,
    }
}