import React, { useState } from 'react';
import Link from 'next/link';
import styles from '@/styles/Footer.module.css';

const Footer: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.footerTop}>
          <button 
            className={styles.toggleButton}
            onClick={() => setIsOpen(!isOpen)}
          >
            <strong className={styles.toggleText}>114114KR</strong>
            <span className={`${styles.toggleArrow} ${isOpen ? styles.open : ''}`}>▼</span>
          </button>
          <div className={styles.links}>
            <Link href="/privacy-policy">
              <span className={styles.privacyLink}>이용약관</span>
            </Link>
            <Link href="/privacy">
              <span className={styles.privacyLink}>개인정보처리방침</span>
            </Link>
            <Link href="https://www.moel.go.kr/info/defaulter/defaulterList.do">
              <span className={styles.privacyLink}>임금체불사업주</span>
            </Link>
          </div>
        </div>
        {isOpen && (
          <div className={styles.content}>
            <div className={styles.companyInfo}>
              <div className={styles.infoRow}>
                <p>(주)레디웍스</p>
                <div className={styles.divider}></div>
                <p>대표: 김민혁</p>
              </div>
              <div className={styles.detailInfo}>
                <div className={styles.infoRow}>
                  <p>사업자등록번호 : 593-81-03089</p>
                </div>
                <div className={styles.infoRow}>
                  <p>직업정보제공사업 신고번호 : J1516020230004</p>
                </div>
                <div className={styles.infoRow}>
                  <p>통신판매업 신고번호 : 2023-성남분당A-1011호</p>
                </div>
                <p className={styles.infoRow}>경기도 평택시 산단로16번길 12, 비동 916호(모곡동, 평택마제스트타워)</p>
              </div>
              <p className={styles.infoRow}>copyright by 주식회사 레디웍스 All rights reserved.</p>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
};

export default Footer;
