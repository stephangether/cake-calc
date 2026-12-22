import { describeBase, recipeShape } from '../domain/geometry'
import { CATEGORIES, type Recipe } from '../domain/types'

interface Props {
  recipes: Recipe[]
  value: string
  onChange: (recipeId: string) => void
  'aria-label'?: string
}

const byName = (a: Recipe, b: Recipe) => a.name.localeCompare(b.name, 'de')

/** Auswahl eines Grundrezepts, nach Kategorie gruppiert. */
export function RecipeSelect({ recipes, value, onChange, ...rest }: Props) {
  const known = recipes.some((r) => r.id === value)
  return (
    <select value={known ? value : ''} onChange={(e) => onChange(e.target.value)} {...rest}>
      {!known && (
        <option value="" disabled>
          {value ? '— gelöschtes Rezept —' : 'Bitte wählen …'}
        </option>
      )}
      {CATEGORIES.map((cat) => {
        const list = recipes.filter((r) => r.category === cat).sort(byName)
        if (!list.length) return null
        return (
          <optgroup key={cat} label={cat}>
            {list.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name || 'Ohne Namen'} ({describeBase(recipeShape(r))})
              </option>
            ))}
          </optgroup>
        )
      })}
    </select>
  )
}
