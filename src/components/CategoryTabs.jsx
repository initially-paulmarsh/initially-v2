import { CATEGORY_LABEL, CATEGORY_ICON } from '../lib/categoryTheme'
import LockIcon from './LockIcon'

const STATUS_MARK = { won: '✓', lost: '×', started: '◐' }
const STATUS_LABEL = { won: 'solved', lost: 'unsolved', started: 'in progress' }

function CategoryTabs({ categories, active, onSelect, statusByCategory, lockedCategories }) {
  return (
    <div className="game-categories" aria-label="Puzzle categories" role="group">
      {categories.map((category) => {
        const status = statusByCategory[category]
        const locked = lockedCategories?.has(category)
        return (
          <button
            key={category}
            type="button"
            aria-pressed={category === active}
            onClick={() => onSelect(category)}
          >
            <span aria-hidden="true">{CATEGORY_ICON[category]}</span>
            {CATEGORY_LABEL[category]}
            {locked ? (
              <>
                <LockIcon className="h-4 w-4" />
                <span className="sr-only">locked</span>
              </>
            ) : STATUS_MARK[status] && (
              <>
                <span className="category-status" aria-hidden="true">{STATUS_MARK[status]}</span>
                <span className="sr-only">{STATUS_LABEL[status]}</span>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default CategoryTabs
