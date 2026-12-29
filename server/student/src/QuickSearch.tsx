import { useEffect, useState } from 'react'
import { ArrowUpRight, Search } from 'lucide-react'
import { motion } from 'motion/react'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from './components/ui/dialog'
type Entry = { title: string; caption: string; url: string; tags?: string[] }
export function QuickSearch({ items, hi, dark }: { items: Entry[]; hi: boolean; dark: boolean }) {
  const [open, toggle] = useState(false)
  const [query, change] = useState('')
  const [index, select] = useState(0)
  useEffect(() => {
    const hotkey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        toggle(true)
      }
    }
    window.addEventListener('keydown', hotkey)
    return () => window.removeEventListener('keydown', hotkey)
  }, [])
  const results = items
    .filter((i) =>
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((term) => [i.title, i.caption, ...(i.tags || [])].join(' ').toLowerCase().includes(term)),
    )
    .slice(0, 12)
  const title = hi ? 'परीक्षा, बैच या अध्याय खोजें' : 'Search exams, batches or chapters'
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        toggle(value)
        change('')
        select(0)
      }}
    >
      <DialogTrigger className="quick-open" aria-label={hi ? 'PaperOne में खोजें' : 'Search PaperOne'}>
        <Search size={17} />
        <kbd>⌘ K</kbd>
      </DialogTrigger>
      <DialogContent className={'page finder ' + (dark ? 'dark' : '')}>
        <DialogTitle>{hi ? 'PaperOne में खोजें' : 'Search PaperOne'}</DialogTitle>
        <DialogDescription className="sr-only">{title}</DialogDescription>
        <label className="search">
          <Search size={18} />
          <input
            aria-label={title}
            value={query}
            placeholder={title}
            onChange={(e) => {
              change(e.target.value)
              select(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[index]) location.assign(results[index].url)
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault()
                const n = Math.max(
                  0,
                  Math.min(results.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)),
                )
                select(n)
                document.getElementById('found-' + n)?.scrollIntoView({ block: 'nearest' })
              }
            }}
          />
        </label>
        <motion.div
          className="matches"
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14 }}
        >
          {results.map((i, n) => (
            <a
              id={'found-' + n}
              key={i.url}
              className={index === n ? 'highlight' : ''}
              href={i.url}
              onMouseEnter={() => select(n)}
            >
              <div>
                {i.title}
                <small>{i.caption}</small>
              </div>
              <ArrowUpRight size={17} />
            </a>
          ))}
          {!results.length && (
            <p role="status">{hi ? 'कोई परिणाम नहीं मिला' : 'No results. Try a subject or exam name.'}</p>
          )}
        </motion.div>
      </DialogContent>
    </Dialog>
  )
}
