import { NextApiRequest, NextApiResponse } from 'next'
import supabase from '@/lib/supabase'

const baseUrl = 'https://114114kr.com'
// 마감일 컬럼이 없어 최근 수정/등록 기준으로 살아있는 공고만 넣는다
const RECENT_DAYS = 90
const PAGE = 1000 // PostgREST 한 번에 최대 1000행

async function fetchRecentJobs() {
  const since = new Date(Date.now() - RECENT_DAYS * 86400000).toISOString()
  const rows: { id: number; updated_time: string | null }[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('jd')
      .select('id, updated_time')
      .not('uploader_id', 'is', null)
      .or('is_hidden.is.null,is_hidden.eq.false')
      .gte('updated_time', since)
      .order('updated_time', { ascending: false })
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) break
  }
  return rows
}

const url = (loc: string, lastmod: string, priority: string) =>
  `<url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><priority>${priority}</priority></url>`

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const jobs = await fetchRecentJobs()
    const now = new Date().toISOString()

    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      [
        url(baseUrl, now, '1.0'),
        url(`${baseUrl}/board`, now, '0.8'),
        url(`${baseUrl}/privacy-policy`, now, '0.5'),
        ...jobs.map(j =>
          url(`${baseUrl}/jd/${j.id}`, new Date(j.updated_time ?? now).toISOString(), '0.7')
        ),
      ].join('\n') +
      `\n</urlset>`

    res.setHeader('Content-Type', 'application/xml')
    // 크롤러가 자주 와도 DB는 1시간에 한 번만 조회되도록 CDN 캐시
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
    res.status(200).send(xml)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Error generating sitemap' })
  }
}
