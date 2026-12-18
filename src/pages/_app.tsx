import '@/styles/globals.css'
import type { AppProps } from 'next/app'
import { AuthProvider } from '@/providers/AuthProvider'
import { UserProvider } from '@/providers/UserProvider'
import { Toaster } from 'react-hot-toast'
import Head from 'next/head'
import Script from 'next/script'
import { TranslationProvider } from '@/contexts/TranslationContext'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

const GA_MEASUREMENT_ID = 'G-RT5E0QKYVV';

function MyApp({ Component, pageProps }: AppProps) {
  const router = useRouter();

  // 개발 모드에서 서비스 워커 해제 (캐시된 에러 페이지 방지)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((r) => r.unregister());
      });
    }
  }, []);

  // 브라우저 스크롤 복원 비활성화 (수동 관리)
  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
  }, []);

  // 상세페이지(/jd/) 진입 시 스크롤 맨 위로
  useEffect(() => {
    const handleRouteChange = (url: string) => {
      // 상세페이지 진입 완료 시 스크롤 맨 위로
      if (url.startsWith('/jd/')) {
        window.scrollTo(0, 0);
      }
      // 클라이언트 이동은 새로고침이 없어 네이버 애널리틱스가 자동 집계 못 함
      const w = window as any;
      if (w.wcs && w.wcs_add) w.wcs_do();
    };

    router.events.on('routeChangeComplete', handleRouteChange);

    return () => {
      router.events.off('routeChangeComplete', handleRouteChange);
    };
  }, [router.events]);

  return (
    <TranslationProvider>
      <AuthProvider>
        <UserProvider>
          <Head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <meta httpEquiv="Cache-Control" content="no-cache, no-store, must-revalidate" />
          <meta httpEquiv="Pragma" content="no-cache" />
          <meta httpEquiv="Expires" content="0" />
          
          {/* PWA 관련 메타 태그 */}
          <meta name="theme-color" content="#000000" />
          <link rel="manifest" href="/manifest.json" />
          <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
          <link rel="shortcut icon" href="/favicon.ico" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="default" />
          <meta name="apple-mobile-web-app-title" content="114114KR" />
          
          {/* 네이버 사이트 인증 */}
          {/* 같은 name 이라 key 없으면 next/head 가 하나만 남김. 옛 것은 이전 개발자 개인계정, 새 것은 회사계정 */}
          <meta key="naver-verify-old" name="naver-site-verification" content="2664c9542e7774437c1d026345f3ef09733c9ae5" />
          <meta key="naver-verify-company" name="naver-site-verification" content="8685bca8cf8afc5412525d90df37898e852ea28d" />
        
          <Script async src="https://www.googletagmanager.com/gtag/js?id=AW-16758883524" />
          <Script id="google-tag" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());

              gtag('config', 'AW-16758883524');
            `}
          </Script>

          <meta name="google-adsense-account" content="ca-pub-5358954637109366"></meta>
          </Head>

          {/* Google Analytics */}
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
          </Script>

          {/* 네이버 애널리틱스 */}
          {/* 인라인 스크립트로 두면 wcslog.js 로드 전에 실행돼 wcs_do() 가 안 불림 → onLoad 에서 호출 */}
          <Script
            src="//wcs.pstatic.net/wcslog.js"
            strategy="afterInteractive"
            onLoad={() => {
              const w = window as any;
              if (!w.wcs_add) w.wcs_add = {};
              w.wcs_add['wa'] = '918d49589fdd18';
              if (w.wcs) w.wcs_do();
            }}
          />

          <Component {...pageProps} />
          <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
        </UserProvider>
      </AuthProvider>
    </TranslationProvider>
  )
}

export default MyApp
