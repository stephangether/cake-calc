import { Link } from 'react-router'
import { Field } from '../components/Field'
import { NumberInput } from '../components/NumberInput'
import { createRecipe, deleteRecipe, duplicateRecipe, findRecipe, recipeUsage } from '../domain/actions'
import { formatEuro, formatNumber } from '../domain/format'
import { recipeShape, surface, volume } from '../domain/geometry'
import { indexById, ingredientCost, recipeCost } from '../domain/pricing'
import { CATEGORIES, type Category, type Recipe, type Scaling } from '../domain/types'
import { useStore } from '../state/useStore'

export function RecipesPage() {
  const { state, update } = useStore()
  const ingredients = indexById(state.ingredients)
  const recipe = findRecipe(state, state.currentRecipeId)

  return (
    <main className="page">
      <div className="split">
        <nav aria-label="Grundrezepte">
          <button className="pri block" type="button" onClick={() => update(createRecipe)}>+ Neues Grundrezept</button>
          {CATEGORIES.map((cat) => {
            const list = state.recipes.filter((r) => r.category === cat).sort((a, b) => a.name.localeCompare(b.name, 'de'))
            if (!list.length) return null
            return (
              <div key={cat}>
                <h3 className="grp">{cat}</h3>
                {list.map((r) => (
                  <button key={r.id} type="button" className="li" aria-current={r.id === recipe?.id}
                    onClick={() => update((d) => { d.currentRecipeId = r.id }, { markDirty: false })}>
                    {r.name || 'Ohne Namen'}
                    <span>{formatEuro(recipeCost(r, ingredients))}</span>
                  </button>
                ))}
              </div>
            )
          })}
          {!state.recipes.length && <p className="empty">Noch keine Grundrezepte.</p>}
        </nav>
        {recipe ? <RecipeEditor key={recipe.id} recipe={recipe} /> : (
          <p className="empty">Wähle links ein Grundrezept oder lege ein neues an.</p>
        )}
      </div>
    </main>
  )
}

function RecipeEditor({ recipe }: { recipe: Recipe }) {
  const { state, update } = useStore()
  const ingredients = indexById(state.ingredients)
  const sortedIngredients = [...state.ingredients].sort((a, b) => a.name.localeCompare(b.name, 'de'))
  const usedIn = recipeUsage(state, recipe.id)
  const base = recipeShape(recipe)
  const edit = (fn: (r: Recipe) => void) =>
    update((d) => {
      const r = findRecipe(d, recipe.id)
      if (r) fn(r)
    })

  return (
    <section aria-label="Grundrezept bearbeiten">
      <div className="card">
        <h2>Grundrezept</h2>
        <div className="row">
          <Field label="Name" className="full">
            {(id) => <input id={id} type="text" value={recipe.name} onChange={(e) => edit((r) => { r.name = e.target.value })} />}
          </Field>
          <Field label="Kategorie">
            {(id) => (
              <select id={id} value={recipe.category} onChange={(e) => edit((r) => {
                r.category = e.target.value as Category
                if (r.category === 'Überzug') r.scaling = 'surface'
              })}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            )}
          </Field>
          <Field label="Umrechnen nach">
            {(id) => (
              <select id={id} value={recipe.scaling} onChange={(e) => edit((r) => { r.scaling = e.target.value as Scaling })}>
                <option value="volume">Volumen</option>
                <option value="surface">Oberfläche</option>
              </select>
            )}
          </Field>
          <p className="hint full flat">Volumen für Teige, Cremes und Füllungen · Oberfläche für Überzüge wie Fondant oder Ganache.</p>
        </div>
      </div>

      <div className="card">
        <h2>Grundgröße</h2>
        <p className="hint">Für diese runde Tortengröße gelten die Mengen unten.</p>
        <div className="row">
          <Field label="Durchmesser (cm)">
            {(id) => <NumberInput id={id} value={recipe.diameter} onValueChange={(v) => edit((r) => { r.diameter = v })} />}
          </Field>
          <Field label="Höhe (cm)">
            {(id) => <NumberInput id={id} value={recipe.height} onValueChange={(v) => edit((r) => { r.height = v })} />}
          </Field>
        </div>
      </div>

      <div className="card">
        <h2>Zutaten</h2>
        {recipe.items.length ? (
          <table className="rt items">
            <thead>
              <tr><th>Zutat</th><th className="num">Menge</th><th>Einheit</th><th className="num">Kosten</th><th /></tr>
            </thead>
            <tbody>
              {recipe.items.map((item, k) => {
                const ing = ingredients.get(item.ingredientId)
                return (
                  <tr key={k}>
                    <td data-l="Zutat" className="wide">
                      <select aria-label="Zutat" value={ing ? item.ingredientId : ''}
                        onChange={(e) => edit((r) => { r.items[k].ingredientId = e.target.value })}>
                        {!ing && <option value="" disabled>{item.ingredientId ? '— gelöschte Zutat —' : 'Bitte wählen …'}</option>}
                        {sortedIngredients.map((i) => <option key={i.id} value={i.id}>{i.name || 'Ohne Namen'}</option>)}
                      </select>
                    </td>
                    <td data-l="Menge">
                      <NumberInput aria-label="Menge" value={item.amount} onValueChange={(v) => edit((r) => { r.items[k].amount = v })} />
                    </td>
                    <td data-l="Einheit">{ing?.unit ?? '–'}</td>
                    <td className="num strong" data-l="Kosten">{formatEuro(ingredientCost(ing, item.amount))}</td>
                    <td>
                      <button className="x" type="button" aria-label="Zutat entfernen"
                        onClick={() => edit((r) => { r.items.splice(k, 1) })}>✕</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : <p className="empty">Noch keine Zutaten.</p>}
        <div className="btns">
          <button className="pri" type="button" onClick={() => edit((r) => { r.items.push({ ingredientId: '', amount: 0 }) })}>+ Zutat</button>
          <Link className="textlink" to="/zutaten">Zutatenliste &amp; Preise bearbeiten</Link>
        </div>
        <div className="sum">
          Kosten bei Grundgröße (Ø {formatNumber(recipe.diameter, 1)} × {formatNumber(recipe.height, 1)} cm):{' '}
          <b data-testid="recipe-cost">{formatEuro(recipeCost(recipe, ingredients))}</b>
          <br />
          <span className="hint">
            Volumen {formatNumber(volume(base) / 1000, 2)} l · Oberfläche {formatNumber(surface(base))} cm² ·{' '}
            {usedIn.length ? `in ${usedIn.length} Torte${usedIn.length > 1 ? 'n' : ''} verwendet` : 'noch in keiner Torte verwendet'}
          </span>
        </div>
      </div>

      <div className="card">
        <Field label="Notizen">
          {(id) => <textarea id={id} value={recipe.note} onChange={(e) => edit((r) => { r.note = e.target.value })} />}
        </Field>
        <div className="btns">
          <button type="button" onClick={() => update((d) => duplicateRecipe(d, recipe.id))}>Duplizieren</button>
          <button className="danger" type="button" onClick={() => {
            const usage = usedIn.length
              ? `\n\nEs wird in ${usedIn.length} Torte(n) verwendet und dort entfernt: ${usedIn.map((c) => c.name).join(', ')}`
              : ''
            if (window.confirm(`„${recipe.name || 'Ohne Namen'}" löschen?${usage}`)) update((d) => deleteRecipe(d, recipe.id))
          }}>Grundrezept löschen</button>
        </div>
      </div>
    </section>
  )
}
