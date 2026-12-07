import Head from 'next/head';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { createClient } from '@supabase/supabase-js';
import Header from '@/components/Header';
import JobDetail from '@/components/JobDetail';
import Footer from '@/components/Footer';
import styles from '@/styles/JobDetailPage.module.css';
import { useLanguage } from '@/hooks/useLanguage';
import MainMenu from '@/components/MainMenu';

// Supabase 클라이언트 설정
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface CommentType {
  id: number;
  created_at: string;
  text: string;
  user_id: string;
  jd_id: number;
}

interface JobDetailType {
  id: number;
  updated_time: string;
  title: string;
  contents: string;
  ad: boolean;
  board_type: string;
  experience: string;
  gender: string;
  education: string;
  age_limit: string;
  required_visa?: string | null;
  salary_type: string;
  salary_detail: string;
  '1depth_category': string;
  '2depth_category': string;
  '1depth_region': string;
  '2depth_region': string;
  work_location_detail: string;
  work_start_time: string;
  work_end_time: string;
  is_two_shift?: boolean;
  work_start_time2?: string;
  work_end_time2?: string;
  is_ads?: boolean;
  content_image?: string | null;
  // 구직정보 전용 필드
  korean_name?: string;
  english_name?: string;
  seeker_gender?: string;
  birth_date?: string;
  nationality?: string;
  visa_status?: string;
  korean_ability?: string;
  work_conditions?: string;
  desired_regions?: string;
  career_history?: string;
  uploader: {
    company_name: string;
    name: string;
    number: string;
  };
}

interface UserData {
  name: string;
}

interface PageProps {
  initialJobDetail: JobDetailType | null;
  initialComments: CommentType[];
}

// getServerSideProps 수정
export async function getServerSideProps({ params }: { params?: { id?: string } }) {
  try {
    const id = params?.id;
    if (!id) {
      return { notFound: true };
    }

    // 채용 정보와 댓글을 병렬로 가져오기
    const [jobResponse, commentsResponse] = await Promise.all([
      supabase
        .from('jd')
        // JobDetailProps.jobDetail이 요구하는 컬럼만 조회한다.
        // select('*')는 embedding(벡터)·contents_preview·analytics_token 등
        // 상세 화면에서 쓰지 않는 컬럼까지 전부 가져온다.
        .select(`
          id, updated_time, title, contents, ad, board_type,
          experience, gender, education, age_limit, required_visa,
          salary_type, salary_detail,
          1depth_category, 2depth_category, 1depth_region, 2depth_region,
          work_location_detail, work_start_time, work_end_time,
          is_two_shift, work_start_time2, work_end_time2,
          is_ads, content_image, contact_name, contact_phone,
          korean_name, english_name, seeker_gender, birth_date,
          nationality, visa_status, korean_ability,
          work_conditions, desired_regions, career_history,
          uploader_id
        `)
        .eq('id', id)
        .single(),
      
      supabase
        .from('comment')
        .select(`
          id,
          created_at,
          text,
          user_id,
          jd_id
        `)
        .eq('jd_id', id)
        .order('created_at', { ascending: false })
    ]);

    if (jobResponse.error || !jobResponse.data) {
      return {
        notFound: true
      };
    }

    // 작성자(업체) 정보는 남의 users 행이라 anon 으로는 못 읽는다.
    // RLS 잠금(users_select_self) 이후 위 조회에 uploader:users(...) 를 조인하면
    // 결과가 null 이 되어 화면에 "정보 없음"만 나오고, 전화번호가 비어 채용담당자
    // 카드(문자보내기 포함)까지 사라졌다.
    // getServerSideProps 는 서버에서만 도므로 여기서 service role 로 따로 읽는다.
    // jd 조회 자체는 anon 그대로 두어 숨김·차단 공고를 거르는 RLS 동작을 유지한다.
    let uploader: { company_name?: string; name?: string; number?: string } | null = null;
    const uploaderId = (jobResponse.data as { uploader_id?: string }).uploader_id;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (uploaderId && serviceRoleKey) {
      const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey);
      const { data } = await admin
        .from('users')
        .select('company_name, name, number')
        .eq('id', uploaderId)
        .maybeSingle();
      uploader = data;
    }

    const processedData = {
      ...jobResponse.data,
      uploader: uploader || { company_name: "정보 없음", name: "정보 없음" },
      board_type: jobResponse.data.board_type
    };

    return {
      props: {
        initialJobDetail: processedData,
        initialComments: commentsResponse.data || []
      }
    };
  } catch (error) {
    console.error('Error fetching data:', error);
    return {
      notFound: true
    };
  }
}

const JobDetailPage: React.FC<PageProps> = ({ initialJobDetail, initialComments }) => {
  const router = useRouter();
  const { id } = router.query;
  const { currentLanguage } = useLanguage();
  const [jobDetail, setJobDetail] = useState<JobDetailType | null>(initialJobDetail);
  const [boardType, setBoardType] = useState<string>(initialJobDetail?.board_type || '0');

  // JD 페이지 진입 시 항상 맨 위로 스크롤 및 조회수 증가
  useEffect(() => {
    window.scrollTo(0, 0);

    if (!id) return;
    const postId = Number(id);
    if (!Number.isFinite(postId)) return;

    let logged = false;
    let sessionId: string | null = null;
    const startedAt = Date.now();

    const trackView = async () => {
      await supabase.rpc('increment_view_count', { post_id: postId });

      sessionId = localStorage.getItem('iltok_session_id');
      if (!sessionId) {
        sessionId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem('iltok_session_id', sessionId);
      }

      const fromParam = typeof router.query.from === 'string' ? router.query.from : null;
      const referrer = typeof document !== 'undefined' ? document.referrer : '';
      const source = fromParam
        || (referrer.includes('114114kr') || referrer.includes('114114KR')
          ? (referrer.includes('/board') ? 'board'
            : referrer.includes('/?') || referrer.endsWith('/') ? 'home'
            : 'internal')
          : referrer
            ? 'external'
            : 'direct');

      const { data: { user } } = await supabase.auth.getUser();

      // .select('id')로 행을 돌려받으면 SELECT 정책(공고 주인만)에 걸려 일반 방문자는
      // INSERT 자체가 거부된다. 돌려받지 않아야 모든 방문자의 조회가 기록된다.
      const { error: insertError } = await supabase
        .from('jd_view_log')
        .insert({
          jd_id: postId,
          viewer_user_id: user?.id ?? null,
          session_id: sessionId,
          referrer: referrer || null,
          source,
          user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 500) : null,
        });

      logged = !insertError;
    };
    trackView();

    let dwellSent = false;
    const updateDwell = () => {
      if (!logged || !sessionId || dwellSent) return;
      dwellSent = true;
      const dwellMs = Date.now() - startedAt;
      // shortcut: 같은 세션이 같은 공고를 탭 두 개로 동시에 열면 둘 다 갱신됨, 체류시간 정밀도가 중요해지면 행 id를 받는 서버 라우트로
      const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/jd_view_log?session_id=eq.${encodeURIComponent(sessionId)}&jd_id=eq.${postId}&dwell_ms=is.null`;
      try {
        fetch(url, {
          method: 'PATCH',
          headers: {
            apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({ dwell_ms: dwellMs }),
          keepalive: true,
        });
      } catch {
        /* noop */
      }
    };

    window.addEventListener('beforeunload', updateDwell);
    window.addEventListener('pagehide', updateDwell);

    return () => {
      updateDwell();
      window.removeEventListener('beforeunload', updateDwell);
      window.removeEventListener('pagehide', updateDwell);
    };
  }, [id, router.query.from]);

  const canonicalUrl = `https://114114KR.com/JobDetailPage/${id}`;

  const structuredData = jobDetail
    ? {
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: jobDetail.title,
        description: jobDetail.contents,
        datePosted: jobDetail.updated_time,
        hiringOrganization: {
          '@type': 'Organization',
          name: jobDetail.uploader.company_name,
        },
      }
    : null;

  return (
    <div className={styles.container}>
      <Head>
        <title>{jobDetail ? `${jobDetail.title} - ${jobDetail.uploader.company_name} | 114114KR` : '채용 상세 | 114114KR'}</title>
        
        {/* SEO 메타 태그 */}
        <meta name="description" content={jobDetail ? `${jobDetail.title} - ${jobDetail.uploader.company_name}의 채용 정보를 확인하세요. ${jobDetail.contents.substring(0, 150)}...` : '114114KR에서 다양한 채용 정보를 확인하세요.'} />
        <meta name="keywords" content={`채용정보, 구인구직, ${jobDetail?.title}, ${jobDetail?.uploader.company_name}, 114114KR`} />
        
        {/* Open Graph 태그 */}
        <meta property="og:title" content={jobDetail ? `${jobDetail.title} - ${jobDetail.uploader.company_name} | 114114KR` : '[114114KR.com] 외국인 특화 채용 플랫폼'} />
        <meta property="og:description" content={jobDetail ? `${jobDetail.contents.substring(0, 200)}...` : '외국인 채용, 가장 빠른 연결'} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content="https://114114kr.com/og-image.png" />
        <meta property="og:site_name" content="114114KR" />
        
        {/* Twitter 카드 */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={jobDetail ? `${jobDetail.title} - ${jobDetail.uploader.company_name} | 114114KR` : '[114114KR.com] 외국인 특화 채용 플랫폼'} />
        <meta name="twitter:description" content={jobDetail ? `${jobDetail.contents.substring(0, 200)}...` : '외국인 채용, 가장 빠른 연결'} />
        <meta name="twitter:image" content="https://114114kr.com/og-image.png" />
        
        <link rel="canonical" href={canonicalUrl} />
      </Head>

      <Header/>
      <MainMenu currentBoardType={boardType} />
      <div className={styles.layout}>
        {jobDetail ? (
          <JobDetail 
            jobDetail={jobDetail}
            initialComments={initialComments}
          />
        ) : (
          <p>채용 정보를 불러오는 중입니다...</p>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default JobDetailPage;
