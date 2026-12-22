import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router'
import { Field } from '../components/Field'
import { ItemsTable } from '../components/ItemsTable'
import { NumberInput } from '../components/NumberInput'
import { ShapeSelect } from '../components/ShapeSelect'
import { createRecipe, deleteRecipe, duplicateRecipe, findRecipe, recipeUsage } from '../domain/actions'
import { createId } from '../domain/factories'
import { formatEuro, formatNumber } from '../domain/format'
import { changeShape, describeShape, recipeShape, surface, volume } from '../domain/geometry'
import { massOf } from '../domain/plan'
import { indexById, recipeCost } from '../domain/pricing'
import { CATEGORIES, type Category, type Recipe, type Scaling } from '../domain/types'
import { useStore } from '../state/useStore'

/**
 * Liste und Rezept: auf dem iPad nebeneinander (Split View),
 * auf dem iPhone erst die Liste, dann das Rezept mit Zurück-Knopf in der Kopfleiste.
 */
export function RecipesPage() {
  const { recipeId } = useParams()
  const { state, update } = useStore()
  const navigate = useNavigate()
  const ingredients = indexById(state.ingredients)
  const recipe = findRecipe(state, recipeId)
  if (recipeId && !recipe) return <Navigate to="/rezepte" replace />

  const create = () => {
    const id = createId()
    update((d) => { createRecipe(d, id) })
    navigate(`/rezepte/${id}`)
  }

  return (
    <main className="page">
      <div className={`split${recipe ? ' detail-open' : ''}`}>
        <nav aria-label="Grundrezepte" className="master">
          <button className="pri block" type="button" onClick={create}>+ Neues Grundrezept</button>
          {CATEGORIES.map((cat) => {
            const list = state.recipes.filter((r) => r.category === cat).sort((a, b) => a.name.localeCompare(b.name, 'de'))
            if (!list.length) return null
            return (
              <div key={cat}>
                <h3 className="grp">{cat}</h3>
                {list.map((r) => (
                  <NavLink key={r.id} to={`/rezepte/${r.id}`} className="li">
                    <span className="li-name">{r.name || 'Ohne Namen'}</span>
                    <span>{formatEuro(recipeCost(r, ingredients))}</span>
                  </NavLink>
                ))}
              </div>
            )
          })}
          {!state.recipes.length && <p className="empty">Noch keine Grundrezepte.</p>}
        </nav>
        <div className="detail">
          {recipe ? <RecipeEditor key={recipe.id} recipe={recipe} /> : (
            <p className="empty">Wähle links ein Grundrezept oder lege ein neues an.</p>
          )}
        </div>
      </div>
    </main>
  )
}

function RecipeEditor({ recipe }: { recipe: Recipe }) {
  const { state, update } = useStore()
  const navigate = useNavigate()
  const ingredients = indexById(state.ingredients)
  const usedIn = recipeUsage(state, recipe.id)
  const base = recipeShape(recipe)
  const baseMass = recipe.items.reduce((sum, it) => {
    const ing = ingredients.get(it.ingredientId)
    return sum + ((ing && massOf(ing, it.amount)) || 0)
  }, 0)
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
        <p className="hint">Für diese Form und Größe gelten die Mengen unten.</p>
        <div className="row">
          <Field label="Form">
            {(id) => <ShapeSelect id={id} value={recipe.shape} onChange={(shape) => edit((r) => changeShape(r, shape))} />}
          </Field>
          {recipe.shape === 'round' ? (
            <Field label="Durchmesser (cm)">
              {(id) => <NumberInput id={id} value={recipe.diameter} onValueChange={(v) => edit((r) => { r.diameter = v })} />}
            </Field>
          ) : (
            <>
              <Field label="Länge (cm)">
                {(id) => <NumberInput id={id} value={recipe.length} onValueChange={(v) => edit((r) => { r.length = v })} />}
              </Field>
              <Field label="Breite (cm)">
                {(id) => <NumberInput id={id} value={recipe.width} onValueChange={(v) => edit((r) => { r.width = v })} />}
              </Field>
            </>
          )}
          <Field label="Höhe (cm)">
            {(id) => <NumberInput id={id} value={recipe.height} onValueChange={(v) => edit((r) => { r.height = v })} />}
          </Field>
        </div>
      </div>

      <div className="card">
        <h2>Zutaten</h2>
        <ItemsTable items={recipe.items} empty="Noch keine Zutaten."
          onChange={(fn, undo) => update((d) => {
            const r = findRecipe(d, recipe.id)
            if (r) fn(r.items)
          }, { undo })} />
        <p className="tight"><Link className="textlink" to="/zutaten">Zutatenliste &amp; Preise bearbeiten</Link></p>
        <div className="sum">
          Kosten bei Grundgröße ({describeShape(base)}):{' '}
          <b data-testid="recipe-cost">{formatEuro(recipeCost(recipe, ingredients))}</b>
          <br />
          <span className="hint">
            Volumen {formatNumber(volume(base) / 1000, 2)} l · Oberfläche {formatNumber(surface(base))} cm² ·{' '}
            {usedIn.length ? `in ${usedIn.length} Torte${usedIn.length > 1 ? 'n' : ''} verwendet` : 'noch in keiner Torte verwendet'}
          </span>
        </div>
      </div>

      <div className="card">
        <h2>Zubereitung</h2>
        <div className="row">
          <Field label="Ofentemperatur (°C)">
            {(id) => <NumberInput id={id} value={recipe.ovenTemperature} placeholder="nicht gebacken"
              onValueChange={(v) => edit((r) => { r.ovenTemperature = v })} />}
          </Field>
          <Field label="Backzeit bei Grundgröße (min)">
            {(id) => <NumberInput id={id} value={recipe.bakeMinutes} onValueChange={(v) => edit((r) => { r.bakeMinutes = v })} />}
          </Field>
          <Field label="Max. Teig pro Rührgang (g)">
            {(id) => <NumberInput id={id} value={recipe.maxBatchMass} onValueChange={(v) => edit((r) => { r.maxBatchMass = v })} />}
          </Field>
        </div>
        <p className="hint tight">
          Teig/Masse bei Grundgröße: ≈ {formatNumber(baseMass)} g. Max. pro Rührgang 0 = Standard aus dem Backplan
          ({formatNumber(state.settings.maxBatchMass)} g).
        </p>
        <Field label="Anleitung – ein Schritt pro Zeile" className="spaced">
          {(id) => <textarea id={id} className="tall" value={recipe.instructions}
            placeholder={'Backofen auf 175 °C vorheizen\nEier mit Zucker aufschlagen\n…'}
            onChange={(e) => edit((r) => { r.instructions = e.target.value })} />}
        </Field>
        <Field label="Notizen" className="spaced">
          {(id) => <textarea id={id} value={recipe.note} onChange={(e) => edit((r) => { r.note = e.target.value })} />}
        </Field>
        <div className="btns">
          <button type="button" onClick={() => {
            const id = createId()
            update((d) => { duplicateRecipe(d, recipe.id, id) })
            navigate(`/rezepte/${id}`)
          }}>Duplizieren</button>
          <button className="danger" type="button" onClick={() => {
            navigate('/rezepte', { replace: true })
            const usage = usedIn.length ? ` und aus ${usedIn.length} Torte(n) entfernt` : ''
            update((d) => deleteRecipe(d, recipe.id), { undo: `„${recipe.name || 'Ohne Namen'}“ gelöscht${usage}` })
          }}>Grundrezept löschen</button>
        </div>
      </div>
    </section>
  )
}
