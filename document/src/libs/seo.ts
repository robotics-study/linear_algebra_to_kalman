// 페이지의 제목, 설명, Open Graph, canonical, hreflang, JSON-LD. index.html에 심어 둔 태그의 값을 바꾼다.
// 설명문은 마케팅 문구가 아니라 학습 내용(주제·개념) 중심으로 쓴다.

import {Lang, pick} from "./i18n";
import {IChapterData} from "../../types/global";
import {CHAPTER_BLURBS} from "../pages/chapters/roadmap";

const ORIGIN = "https://robotics-study.github.io";
const BASE_PATH = "/linear_algebra_to_kalman/";

const SITE: Record<Lang, string> = {
    en: "Linear Algebra → Kalman · Study",
    ko: "선형대수에서 칼만필터까지 · 스터디",
}

// 원 교재 — 페이지 구조화 데이터의 isBasedOn 에 공통으로 붙는다.
const SOURCE_BOOK = {
    "@type": "Book",
    name: "ROB 501: Mathematics for Robotics",
    author: "Jessy W. Grizzle",
    publisher: "University of Michigan",
} as const

const set = (tag: string, key: Attributes, value: Attributes) => {
    const selector = tag + Object.entries(key).map(([k, v]) => `[${k}="${v}"]`).join("")
    let el = document.head.querySelector(selector)
    if (!el) {
        el = document.createElement(tag)
        for (const [k, v] of Object.entries(key)) el.setAttribute(k, v)
        document.head.appendChild(el)
    }
    for (const [k, v] of Object.entries(value)) el.setAttribute(k, v)
}

const LONGEST = 160         // 검색 결과가 보통 보여 주는 설명의 길이

// 앞에서부터 정한 길이에 들어가는 문장까지만 둔다. 문장은 중간에서 자르지 않는다.
function opening(text: string): string {
    const sentences = text.split(/(?<=\.)\s+(?=[A-Z가-힣])/)
    let n = sentences.length
    while (n > 1 && sentences.slice(0, n).join(" ").length > LONGEST) n--
    return sentences.slice(0, n).join(" ")
}

// 소개 뒤에, 정한 길이를 넘지 않을 만큼만 절 제목을 붙인다.
function describe(lang: Lang, text: string, topics: string[]): string {
    const intro = opening(text)
    const label = lang === "ko" ? "주요 내용: " : "Topics: "
    const join = (n: number) => `${intro} ${label}${topics.slice(0, n).join(", ")}.`.trim()
    let n = topics.length
    while (n > 0 && join(n).length > LONGEST) n--
    return n > 0 ? join(n) : intro
}

// 해시·잡다한 파라미터를 뺀 정규화 URL. 챕터는 /chapter/N/ 경로, 한국어는 앞에 ko/를 붙인다.
export function pageUrl(lang: Lang, chapter?: number): string {
    const path = chapter !== undefined ? `chapter/${chapter}/` : ""
    return `${ORIGIN}${BASE_PATH}${lang === "ko" ? "ko/" : ""}${path}`
}

declare global {
    interface Window {
        gtag?: (...args: unknown[]) => void
    }
}

// SPA 라우트 변경마다 GA4 page_view 를 직접 보낸다 (index.html 은 send_page_view: false).
// 로컬 개발 트래픽은 집계를 오염시키므로 배포 호스트에서만 보낸다.
function trackPageView(title: string) {
    if (!window.location.hostname.endsWith("github.io")) return
    window.gtag?.("event", "page_view", {
        page_title: title,
        page_location: window.location.href,
        page_path: window.location.pathname + window.location.search,
    })
}

export interface PageMeta {
    title: string
    description: string
    lang: Lang
    chapter?: IChapterData
}

type Attributes = Record<string, string>

// 문서 머리글. 화면은 이 값으로 태그를 고치고, scripts/prerender.mjs는 같은 값을 HTML에 적는다.
export interface Head {
    title: string
    lang: Lang
    url: string
    tags: Array<[tag: "meta" | "link", key: Attributes, value: Attributes]>
    data: object
}

export function headOf({title, description, lang, chapter}: PageMeta): Head {
    const url = pageUrl(lang, chapter?.chapter)
    const [en, ko] = [pageUrl("en", chapter?.chapter), pageUrl("ko", chapter?.chapter)]
    const [locale, other] = lang === "ko" ? ["ko_KR", "en_US"] : ["en_US", "ko_KR"]
    const tags: Head["tags"] = [
        ["meta", {name: "description"}, {content: description}],
        ["meta", {property: "og:type"}, {content: chapter ? "article" : "website"}],
        ["meta", {property: "og:locale"}, {content: locale}],
        ["meta", {property: "og:locale:alternate"}, {content: other}],
        ["meta", {property: "og:title"}, {content: title}],
        ["meta", {property: "og:description"}, {content: description}],
        ["meta", {property: "og:url"}, {content: url}],
        ["meta", {name: "twitter:title"}, {content: title}],
        ["meta", {name: "twitter:description"}, {content: description}],
        ["link", {rel: "canonical"}, {href: url}],
        ["link", {rel: "alternate", hreflang: "en"}, {href: en}],
        ["link", {rel: "alternate", hreflang: "ko"}, {href: ko}],
        ["link", {rel: "alternate", hreflang: "x-default"}, {href: en}],
    ]
    const data = chapter
        ? {
            "@context": "https://schema.org",
            "@type": "TechArticle",
            headline: title,
            description,
            inLanguage: lang,
            url,
            isPartOf: {
                "@type": "WebSite",
                name: SITE[lang],
                url: pageUrl(lang),
            },
            about: (chapter.sections ?? []).map((s) => pick(lang, s)),
            isBasedOn: SOURCE_BOOK,
        }
        : {
            "@context": "https://schema.org",
            "@type": "LearningResource",
            name: SITE[lang],
            description,
            url,
            inLanguage: ["en", "ko"],
            learningResourceType: "Study notes",
            about: [
                "Mathematical Proof", "Linear Algebra", "Vector Space", "Eigenvalue",
                "Inner Product Space", "Least Squares", "QR Factorization",
                "Singular Value Decomposition", "LU Factorization", "Cholesky Factorization",
                "Probability", "Estimation", "Kalman Filter", "Real Analysis",
                "Contraction Mapping", "Compactness", "Convex Optimization",
            ],
            isBasedOn: SOURCE_BOOK,
        }
    return {title, lang, url, tags, data}
}

export function applyPageMeta(meta: PageMeta) {
    const {title, lang, tags, data} = headOf(meta)
    document.title = title
    document.documentElement.lang = lang
    for (const [tag, key, value] of tags) set(tag, key, value)
    const script = document.getElementById("page-jsonld")
    if (script) script.textContent = JSON.stringify(data)
    trackPageView(title)
}

const HOME_DESC: Record<Lang, string> = {
    en:
        "Study notes on Mathematics for Robotics (ROB 501): proofs, linear algebra, least squares, matrix " +
        "factorizations, the Kalman filter, real analysis and optimization.",
    ko:
        "Mathematics for Robotics (ROB 501) 학습 노트. 증명 기법, 추상 선형대수, 내적 공간과 최소제곱, 행렬 분해, 칼만 필터, 실해석, 최적화를 다룬다.",
}

// 챕터 → 페이지 메타. 설명은 챕터 한 줄 소개(내용 요약) + 주요 절 제목으로 만든다.
export function chapterMeta(lang: Lang, chapter?: IChapterData): PageMeta {
    if (!chapter) {
        return {title: SITE[lang], description: HOME_DESC[lang], lang}
    }
    const title = pick(lang, chapter.title)
    const blurb = CHAPTER_BLURBS.find((b) => b.n === chapter.chapter)?.blurb
    const topics = (chapter.sections ?? []).map((s) => pick(lang, s))
    const intro = blurb ? pick(lang, blurb) : ""
    return {
        title: `${title} · Ch.${chapter.chapter} · ${SITE[lang]}`,
        description: describe(lang, intro, topics),
        lang,
        chapter,
    }
}
