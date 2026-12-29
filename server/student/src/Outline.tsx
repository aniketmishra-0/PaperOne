import { useState } from 'react'
import { BookOpen, Clock3, MonitorPlay, Plus, ClipboardList } from 'lucide-react'
import { motion } from 'motion/react'
import { catalog, study } from './catalog'
type Catalog = ReturnType<typeof catalog>
type Item = Catalog['courses'][number] | Catalog['papers'][number]

export function Outline({ item, hi }: { item: Item; hi: boolean }) {
  const [subject, pick] = useState('')
  const t = (en: string, hn: string) => (hi ? hn : en)
  const course = 'lectures' in item
  const heading = course ? t('Course syllabus', 'बैच का सिलेबस') : t('Paper pattern', 'परीक्षा का पैटर्न')
  const subjects = course ? Array.from(new Set(item.lectures.map((l) => l.subject))) : []
  return (
    <section className="outline-panel">
      <div className="outline-heading">
        <h2>{heading}</h2>
        {course ? (
          <div className="topic-select">
            {['', ...subjects].map((s) => (
              <button key={s} aria-pressed={subject === s} onClick={() => pick(s)}>
                {s || t('All subjects', 'सभी विषय')}
              </button>
            ))}
          </div>
        ) : (
          <span>
            <Clock3 size={17} /> {item.mins} {t('minutes', 'मिनट')}
          </span>
        )}
      </div>
      <div className="outline-main">
        <div className="outline-rows">
          {course
            ? item.lectures.map((l, i) =>
                subject && l.subject !== subject ? null : (
                  <details key={l.id}>
                    <summary>
                      <span className="number">{String(i + 1).padStart(2, '0')}</span>
                      <span>
                        <small>
                          {l.subject} · {l.ch}
                        </small>
                        {l.title}
                      </span>
                      <span className="duration">{l.dur}</span>
                      <Plus size={18} />
                    </summary>
                    <p>{l.desc || l.title}</p>
                  </details>
                ),
              )
            : Object.entries(item.subjectCounts || { [t('Questions', 'प्रश्न')]: item.count }).map(
                ([name, count]) => (
                  <div key={name} className="distribution">
                    <div>
                      <strong>
                        {name}
                        {item.optionalSections?.includes(name) ? (
                          <small className="ml-2 opacity-70">({t('Optional', 'वैकल्पिक')})</small>
                        ) : null}
                      </strong>
                      <span>
                        {count} {t(count === 1 ? 'question' : 'questions', 'प्रश्न')}
                      </span>
                    </div>
                    <div className="measure">
                      <motion.div
                        initial={{ scaleX: 0.05 }}
                        animate={{ scaleX: (count ?? 0) / item.count }}
                        transition={{ duration: 0.32 }}
                      />
                    </div>
                  </div>
                ),
              )}
        </div>
        <div className="outline-info">
          {course ? (
            <>
              <MonitorPlay />
              <strong>
                {item.lectures.length} {t('classes', 'क्लास')}
              </strong>
              <p>{item.tags.join(' · ')}</p>
            </>
          ) : (
            <>
              <ClipboardList />
              <strong>
                {item.marks
                  ? item.marks + ' ' + t('marks', 'अंक')
                  : item.count + ' ' + t('questions', 'प्रश्न')}
              </strong>
              <p>
                {[
                  item.categorySection || item.seriesTitle,
                  item.diff,
                  item.template && item.template !== 'Standard' ? item.template : '',
                  item.language,
                  item.mode && item.mode !== 'ONLINE' ? item.mode : '',
                  item.tag,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {item.syllabus && <p className="text-xs opacity-80">{item.syllabus}</p>}
            </>
          )}
          <a href={course ? '/batches' : '/test-series'}>
            <ClipboardList size={16} />
            {course ? t('All batches', 'सभी बैच') : t('All tests', 'सभी टेस्ट')}
          </a>
        </div>
      </div>
    </section>
  )
}
