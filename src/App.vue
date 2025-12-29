<template>
  <main class="wrap">
    <h1>Задача о рюкзаке</h1>

    <div class="menu">
      <button @click="mode='file'">Загрузка из файла</button>
      <button @click="mode='add'">Добавить</button>
      <button @click="mode='edit'">Изменить</button>
      <button @click="mode='delete'">Удалить</button>
      <button @click="mode='max'">Макс. вес</button>
      <button @click="mode='view'">Просмотр рюкзака</button>
      <button class="ghost" @click="resetAll">Сброс</button>
    </div>

    <!-- FILE -->
    <section v-if="mode==='file'" class="card">
      <h2>Заполнение списка предметов из файла</h2>
      <p class="hint">
        Формат строк: <code>name weight price</code> (через пробел)
        или <code>name,weight,price</code> / <code>name;weight;price</code>.
      </p>

      <input type="file" accept=".txt,.csv" @change="onFile" />
    </section>

    <!-- ADD -->
    <section v-else-if="mode==='add'" class="card">
      <h2>Добавление предмета</h2>

      <div class="grid">
        <label>Название <input class="input" v-model="form.name" /></label>
        <label>Вес <input class="input" v-model="form.weight" /></label>
        <label>Цена <input class="input" v-model="form.price" /></label>
      </div>

      <div class="actions">
        <button @click="addItem">Добавить</button>
      </div>
    </section>

    <!-- EDIT -->
    <section v-else-if="mode==='edit'" class="card">
      <h2>Изменение предмета</h2>

      <label>Выбери предмет:
        <select class="input" v-model="selectedIndex">
          <option :value="-1">—</option>
          <option v-for="(it, idx) in items" :key="idx" :value="idx">
            {{ idx+1 }}. {{ it.name }} (w={{ it.weight }}, p={{ it.price }})
          </option>
        </select>
      </label>

      <div v-if="selectedIndex>=0" class="grid">
        <label>Название <input class="input" v-model="form.name" /></label>
        <label>Вес <input class="input" v-model="form.weight" /></label>
        <label>Цена <input class="input" v-model="form.price" /></label>
      </div>

      <div class="actions">
        <button :disabled="selectedIndex<0" @click="applyEdit">Сохранить</button>
      </div>
    </section>

    <!-- DELETE -->
    <section v-else-if="mode==='delete'" class="card">
      <h2>Удаление предмета</h2>

      <label>Выбери предмет:
        <select class="input" v-model="selectedIndex">
          <option :value="-1">—</option>
          <option v-for="(it, idx) in items" :key="idx" :value="idx">
            {{ idx+1 }}. {{ it.name }} (w={{ it.weight }}, p={{ it.price }})
          </option>
        </select>
      </label>

      <div class="actions">
        <button :disabled="selectedIndex<0" @click="deleteItem">Удалить</button>
      </div>
    </section>

    <!-- MAX WEIGHT -->
    <section v-else-if="mode==='max'" class="card">
      <h2>Задание максимального веса рюкзака</h2>

      <label>Максимальный вес:
        <input class="input" v-model="maxWeightStr" placeholder="Напр: 10" />
      </label>

      <div class="actions">
        <button @click="setMaxWeight">Установить</button>
      </div>
    </section>

    <!-- VIEW -->
    <section v-else-if="mode==='view'" class="card">
      <h2>Просмотр содержимого рюкзака</h2>

      <div class="hint">
        Всего предметов: <b>{{ items.length }}</b> · Макс. вес: <b>{{ backpack.maxWeight }}</b>
      </div>

      <div class="actions">
        <button @click="solve">Рассчитать оптимальный набор</button>
      </div>

      <div v-if="solution" class="out">
        <div><b>Максимальная стоимость:</b> {{ solution.bestValue }}</div>
        <div><b>Итоговый вес:</b> {{ solution.totalWeight }} / {{ backpack.maxWeight }}</div>

        <div class="list" v-if="solution.chosenItems.length">
          <div class="rowItem" v-for="(it, idx) in solution.chosenItems" :key="idx">
            {{ idx+1 }}. {{ it.name }} — вес {{ it.weight }}, цена {{ it.price }}
          </div>
        </div>
        <div v-else class="hint">Ничего не выбрано (возможно, maxWeight = 0 или все веса больше).</div>
      </div>
    </section>

    <!-- DEFAULT -->
    <section v-else class="hint">
      Выбери пункт меню.
    </section>

    <section class="card">
      <h2>Список предметов</h2>

      <div v-if="items.length" class="list">
        <div class="rowItem" v-for="(it, idx) in items" :key="idx">
          {{ idx+1 }}. {{ it.name }} — вес {{ it.weight }}, цена {{ it.price }}
        </div>
      </div>
      <div v-else class="hint">Пока пусто. Добавь предметы или загрузи из файла.</div>
    </section>

    <div v-if="error" class="error"><b>Ошибка:</b> {{ error }}</div>
  </main>
</template>

<script setup>
import { ref, watch } from "vue"
import { useBackpack } from "./omposables/useBackpackRecursive.js"

const { Item, Backpack, parseItemsFromText, solveBackpackRecursive } = useBackpack()
const mode = ref("file")
const items = ref([])
const backpack = ref(new Backpack(10))
const maxWeightStr = ref(String(backpack.value.maxWeight))
const selectedIndex = ref(-1)
const form = ref({ name: "", weight: "", price: "" })
const solution = ref(null)
const error = ref("")

watch(selectedIndex, (idx) => {
  if (idx >= 0 && items.value[idx]) {
    const it = items.value[idx]

    form.value = { name: it.name, weight: String(it.weight), price: String(it.price) }
  }
})

function resetAll() {
  error.value = ""
  solution.value = null
  items.value = []
  backpack.value = new Backpack(10)
  maxWeightStr.value = "10"
  selectedIndex.value = -1
  form.value = { name: "", weight: "", price: "" }
}

function addItem() {
  error.value = ""
  solution.value = null

  const name = form.value.name.trim()
  const weight = Number(form.value.weight)
  const price = Number(form.value.price)

  if (!name) return (error.value = "Название не может быть пустым")
  if (!Number.isFinite(weight) || weight < 0) return (error.value = "Вес должен быть числом")
  if (!Number.isFinite(price) || price < 0) return (error.value = "Цена должна быть числом")

  items.value.push(new Item(name, weight, price))
  form.value = { name: "", weight: "", price: "" }
}

function applyEdit() {
  error.value = ""
  solution.value = null

  const idx = selectedIndex.value
  if (idx < 0 || !items.value[idx]) return

  const name = form.value.name.trim()
  const weight = Number(form.value.weight)
  const price = Number(form.value.price)

  if (!name) return (error.value = "Название не может быть пустым")
  if (!Number.isFinite(weight) || weight < 0) return (error.value = "Вес должен быть числом")
  if (!Number.isFinite(price) || price < 0) return (error.value = "Цена должна быть числом")

  items.value[idx] = new Item(name, weight, price)
}

function deleteItem() {
  error.value = ""
  solution.value = null

  const idx = selectedIndex.value
  if (idx < 0 || !items.value[idx]) return

  items.value.splice(idx, 1)
  selectedIndex.value = -1
}

function setMaxWeight() {
  error.value = ""
  solution.value = null

  const w = Number(maxWeightStr.value)
  if (!Number.isFinite(w) || w < 0) return (error.value = "Максимальный вес должен быть числом")

  backpack.value.setMaxWeight(w)
}

async function onFile(e) {
  error.value = "";
  solution.value = null

  const file = e.target.files?.[0]

  if (!file) return

  try {
    const text = await file.text()
    const parsed = parseItemsFromText(text)

    items.value = parsed
    selectedIndex.value = -1
  } catch (err) {
    error.value = err?.message ?? String(err)
  } finally {
    e.target.value = ""
  }
}

function solve() {
  error.value = ""
  solution.value = null

  try {
    const res = solveBackpackRecursive(items.value, backpack.value.maxWeight)
    solution.value = res

    backpack.value.setItems(res.chosenItems)
  } catch (err) {
    error.value = err?.message ?? String(err)
  }
}
</script>