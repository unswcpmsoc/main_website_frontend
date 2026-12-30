// Which blog posts to read next: those that share the most telling words and topics with this one.
export interface Listed {
    slug: string
    blog_name: string
    tldr_text: string
    tags: string[]
}

const COMMON = new Set(
    ('the and for that this with you your are was were can will have has had not but what when how why from into there their they them then than its our out over under one two three ' +
        'also all any some each every more most much many may might must should would could about above after before again because been being both between does doing did here only other such same ' +
        'very just like well make made let get got give given take use used using way ways first second say see show know find need want where which while who whose let lets post blog article ' +
        'problem problems solution solve solved solving question example number numbers consider suppose week cpmsoc').split(' '),
)

// Fields that different words belong to: a post about common divisors goes with one on number theory
const FIELDS = [
    /number theory|divisors?\b|divisible|factoris|\bfactors?\b|\bprimes?\b|\bgcd\b|modul(o|ar)|congruen|bezout|bézout|euclid/g,
    /calculus|integrals?\b|differential|derivative|taylor|\bseries\b/g,
    /polynomial|generating function|binomial|coefficient|complex number|real numbers/g,
    /induction|inductive|divide.and.conquer|d&(amp;)?c\b|dynamic programming|recursi|recurrence/g,
    /probability|random|distribution|statistic|expected value/g,
    /\bgraphs?\b|\bbridges\b|\bregions\b|combinatori|invariant|\bboard\b/g,
    /data structure|\bmerge|segment tree|\bsets?\b.{0,200}\bmerge|c\+\+|complexity|\bo\(n/g,
    /quiz|contest|competition|competitive|training/g,
]
const fieldsOf = (text: string) => FIELDS.map((field) => (text.toLowerCase().match(field) ?? []).length)

// "Polynomials" and "polynomial" count as one word, "D&C" as divide and conquer
function words(text: string) {
    return text
        .toLowerCase()
        .replace(/d&(amp;)?c\b/g, 'divide conquer')
        .replace(/https?:\S+/g, ' ')
        .split(/[^a-z0-9]+/)
        .filter((word) => word.length > 2 && !COMMON.has(word) && !/^\d{1,2}$|^20\d\d$/.test(word))
        .map((word) => word.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1'))
}

export function similarPosts<T extends Listed>(current: Listed & { text?: string }, posts: T[], count = 3): T[] {
    const others = posts.filter((post) => post.slug !== current.slug)
    const titles = others.map((post) => new Set(words(post.blog_name)))
    const summaries = others.map((post) => new Set(words(post.tldr_text)))
    const rarity = (word: string) => Math.log((others.length + 1) / (others.filter((_, i) => titles[i].has(word) || summaries[i].has(word)).length + 0.5))

    const title = new Set(words(current.blog_name))
    const summary = new Set(words(current.tldr_text))
    const body = new Map<string, number>()
    for (const word of words(current.text ?? '')) body.set(word, (body.get(word) ?? 0) + 1)
    const weight = (word: string) => (title.has(word) ? 3 : 0) + (summary.has(word) ? 1 : 0) + Math.min(1.5, Math.log1p(body.get(word) ?? 0) / 2)

    const about = fieldsOf(`${current.blog_name} ${current.tldr_text}`)
    const inText = fieldsOf(current.text ?? '')
    // how much this post is about each field, from 0 to 1
    const fields = about.map((n, k) => Math.min(1, n * 0.6 + Math.log1p(inText[k]) / 4))

    return others
        .map((post, i) => {
            const inTitle = fieldsOf(post.blog_name)
            const inSummary = fieldsOf(post.tldr_text)
            const field = Math.max(...fields.map((n, k) => n * (inTitle[k] ? 1 : inSummary[k] ? 0.6 : 0)))
            let words = 0
            for (const word of new Set([...titles[i], ...summaries[i]])) words += weight(word) * rarity(word) * (titles[i].has(word) ? 2 : 1)
            const shared = post.tags.filter((tag) => current.tags.includes(tag)).length
            const topics = shared / Math.max(1, new Set([...post.tags, ...current.tags]).size)
            return { post, score: words / Math.sqrt(8 + titles[i].size * 2 + summaries[i].size) + topics * 4 + field * 4 }
        })
        // posts that score the same keep the list's order, newest first
        .sort((a, b) => b.score - a.score)
        .slice(0, count)
        .map(({ post }) => post)
}
