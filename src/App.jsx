import { useState } from 'react'
import './App.css'

const pages = {
  '/': {
    title: 'सरकारी नौकरी और परीक्षा अपडेट',
    intro: 'भारत में सरकारी नौकरी, भर्ती, परीक्षा परिणाम और एडमिट कार्ड की जानकारी एक जगह।',
    sections: [
      ['Latest Government Jobs', 'नई सरकारी भर्तियों की जानकारी'],
      ['Results', 'सरकारी परीक्षाओं के परिणाम'],
      ['Admit Cards', 'आगामी परीक्षाओं के प्रवेश पत्र'],
      ['Answer Keys', 'परीक्षाओं की उत्तर कुंजी'],
      ['Admissions', 'कॉलेज और विश्वविद्यालय प्रवेश'],
      ['Syllabus & Exam Calendar', 'पाठ्यक्रम और परीक्षा कार्यक्रम']
    ]
  },
  '/latest-jobs': {
    title: 'Latest Government Jobs',
    intro: 'भारत में केंद्र और राज्य सरकार की नई भर्तियों की जानकारी।',
    sections: [['नई सरकारी भर्तियां', 'भर्ती की आधिकारिक अधिसूचना, योग्यता, आवेदन तिथि और फीस हमेशा संबंधित विभाग की वेबसाइट पर जाँचें।']]
  },
  '/results': {
    title: 'Government Exam Results',
    intro: 'सरकारी भर्ती परीक्षाओं के रिजल्ट और चयन सूची से जुड़ी जानकारी।',
    sections: [['Latest Results', 'रिजल्ट और मेरिट लिस्ट के लिए संबंधित परीक्षा बोर्ड की आधिकारिक वेबसाइट देखें।']]
  },
  '/admit-card': {
    title: 'Admit Card',
    intro: 'सरकारी भर्ती और प्रतियोगी परीक्षाओं के एडमिट कार्ड की जानकारी।',
    sections: [['Latest Admit Cards', 'प्रवेश पत्र जारी होने की पुष्टि आधिकारिक परीक्षा पोर्टल से करें।']]
  },
  '/answer-key': {
    title: 'Answer Key',
    intro: 'सरकारी परीक्षाओं की उत्तर कुंजी और आपत्ति प्रक्रिया की जानकारी।',
    sections: [['Latest Answer Keys', 'उत्तर कुंजी और आपत्ति की अंतिम तारीख आधिकारिक नोटिस से जाँचें।']]
  },
  '/admissions': {
    title: 'Admissions',
    intro: 'कॉलेज, विश्वविद्यालय और विभिन्न शैक्षणिक पाठ्यक्रमों में प्रवेश की जानकारी।',
    sections: [['Admission Updates', 'प्रवेश प्रक्रिया, योग्यता और फीस की पुष्टि संबंधित संस्थान से करें।']]
  },
  '/syllabus': {
    title: 'Syllabus & Exam Calendar',
    intro: 'सरकारी परीक्षाओं के सिलेबस, परीक्षा पैटर्न और परीक्षा कार्यक्रम।',
    sections: [['Exam Syllabus', 'सही और नवीनतम पाठ्यक्रम के लिए आधिकारिक परीक्षा अधिसूचना देखें।']]
  },
  '/haryana-jobs': {
    title: 'Haryana Government Jobs',
    intro: 'हरियाणा राज्य की सरकारी नौकरियों और भर्ती परीक्षाओं की जानकारी।',
    sections: [['Haryana Recruitment Updates', 'हरियाणा की भर्तियों के लिए संबंधित विभाग और भर्ती बोर्ड की आधिकारिक वेबसाइट देखें।']]
  },
  '/up-jobs': {
    title: 'Uttar Pradesh Government Jobs',
    intro: 'उत्तर प्रदेश राज्य की सरकारी नौकरियों और भर्ती परीक्षाओं की जानकारी।',
    sections: [['उत्तर प्रदेश Recruitment Updates', 'उत्तर प्रदेश की भर्तियों, योग्यता, आवेदन तिथि और फीस की पुष्टि संबंधित विभाग की आधिकारिक अधिसूचना से करें।']]
  },
  '/rajasthan-jobs': {
    title: 'Rajasthan Government Jobs',
    intro: 'राजस्थान राज्य की सरकारी नौकरियों और भर्ती परीक्षाओं की जानकारी।',
    sections: [['राजस्थान Recruitment Updates', 'राजस्थान की भर्तियों, योग्यता, आवेदन तिथि और फीस की पुष्टि संबंधित विभाग की आधिकारिक अधिसूचना से करें।']]
  },
  '/delhi-jobs': {
    title: 'Delhi Government Jobs',
    intro: 'दिल्ली राज्य की सरकारी नौकरियों और भर्ती परीक्षाओं की जानकारी।',
    sections: [['दिल्ली Recruitment Updates', 'दिल्ली की भर्तियों, योग्यता, आवेदन तिथि और फीस की पुष्टि संबंधित विभाग की आधिकारिक अधिसूचना से करें।']]
  },
  '/bihar-jobs': {
    title: 'Bihar Government Jobs',
    intro: 'बिहार राज्य की सरकारी नौकरियों और भर्ती परीक्षाओं की जानकारी।',
    sections: [['बिहार Recruitment Updates', 'बिहार की भर्तियों, योग्यता, आवेदन तिथि और फीस की पुष्टि संबंधित विभाग की आधिकारिक अधिसूचना से करें।']]
  },
  '/mp-jobs': {
    title: 'Madhya Pradesh Government Jobs',
    intro: 'मध्य प्रदेश राज्य की सरकारी नौकरियों और भर्ती परीक्षाओं की जानकारी।',
    sections: [['मध्य प्रदेश Recruitment Updates', 'मध्य प्रदेश की भर्तियों, योग्यता, आवेदन तिथि और फीस की पुष्टि संबंधित विभाग की आधिकारिक अधिसूचना से करें।']]
  },
  '/all-india-jobs': {
    title: 'All India Government Jobs',
    intro: 'ऑल इंडिया राज्य की सरकारी नौकरियों और भर्ती परीक्षाओं की जानकारी।',
    sections: [['ऑल इंडिया Recruitment Updates', 'ऑल इंडिया की भर्तियों, योग्यता, आवेदन तिथि और फीस की पुष्टि संबंधित विभाग की आधिकारिक अधिसूचना से करें।']]
  },

  '/about-us': {
    title: 'About URL36',
    intro: 'URL36 एक स्वतंत्र निजी सूचना पोर्टल है।',
    sections: [['हमारा उद्देश्य', 'हमारा उद्देश्य सरकारी नौकरी, परीक्षा, रिजल्ट, एडमिट कार्ड और शिक्षा से जुड़ी जानकारी सरल भाषा में पाठकों तक पहुँचाना है।'], ['महत्वपूर्ण जानकारी', 'URL36 किसी सरकारी विभाग या सरकारी संस्था की आधिकारिक वेबसाइट नहीं है।']]
  },
  '/contact-us': {
    title: 'Contact Us',
    intro: 'वेबसाइट से जुड़ी जानकारी, सुझाव या सुधार के लिए संपर्क करें।',
    sections: [['संपर्क जानकारी', 'हमारी आधिकारिक संपर्क ईमेल जानकारी शीघ्र अपडेट की जाएगी। फिलहाल किसी अनजान व्यक्ति को निजी दस्तावेज या भुगतान न भेजें।']]
  },
  '/privacy-policy': {
    title: 'Privacy Policy',
    intro: 'URL36 पर आपकी गोपनीयता हमारे लिए महत्वपूर्ण है।',
    sections: [
      ['जानकारी', 'वेबसाइट उपयोग के दौरान ब्राउज़र और सर्वर सामान्य तकनीकी जानकारी प्राप्त कर सकते हैं।'],
      ['Cookies और विज्ञापन', 'यदि Google AdSense या अन्य विज्ञापन सेवाएँ विज्ञापन दिखाती हैं, तो वे कुकीज़ या समान तकनीकों का उपयोग कर सकती हैं।'],
      ['Third-party websites', 'हमारी वेबसाइट पर बाहरी वेबसाइटों के लिंक हो सकते हैं। उनकी गोपनीयता नीतियों और शर्तों के लिए संबंधित वेबसाइट देखें।'],
      ['Policy updates', 'इस नीति में समय-समय पर बदलाव किए जा सकते हैं।']
    ]
  },
  '/disclaimer': {
    title: 'Disclaimer',
    intro: 'URL36 एक स्वतंत्र और गैर-सरकारी सूचना पोर्टल है।',
    sections: [
      ['सरकारी संबंध', 'URL36 किसी केंद्र या राज्य सरकार, सरकारी विभाग, भर्ती बोर्ड या परीक्षा संस्था से संबद्ध नहीं है।'],
      ['जानकारी की पुष्टि', 'हम जानकारी को सही रखने का प्रयास करते हैं, लेकिन तारीख, योग्यता, फीस, रिक्तियों और परिणाम की पुष्टि हमेशा आधिकारिक अधिसूचना से करें।'],
      ['बाहरी लिंक', 'बाहरी वेबसाइटों पर उपलब्ध सामग्री और सेवाओं की जिम्मेदारी संबंधित वेबसाइट की है।']
    ]
  }
}

const nav = [
  ['Home', '/'],
  ['Latest Jobs', '/latest-jobs/'],
  ['Results', '/results/'],
  ['Admit Card', '/admit-card/'],
  ['Answer Key', '/answer-key/'],
  ['Admissions', '/admissions/'],
  ['Syllabus', '/syllabus/'],
  ['Haryana Jobs', '/haryana-jobs/'],
  ['Uttar Pradesh Jobs', '/up-jobs/'],
  ['Rajasthan Jobs', '/rajasthan-jobs/'],
  ['Delhi Jobs', '/delhi-jobs/'],
  ['Bihar Jobs', '/bihar-jobs/'],
  ['Madhya Pradesh Jobs', '/mp-jobs/'],
  ['All India Jobs', '/all-india-jobs/']
]

const quickLinks = [
  ['Latest Jobs', '/latest-jobs/'],
  ['Results', '/results/'],
  ['Admit Card', '/admit-card/'],
  ['Answer Key', '/answer-key/'],
  ['Admissions', '/admissions/'],
  ['Syllabus', '/syllabus/'],
  ['Haryana Jobs', '/haryana-jobs/'],
  ['Uttar Pradesh Jobs', '/up-jobs/'],
  ['Rajasthan Jobs', '/rajasthan-jobs/'],
  ['Delhi Jobs', '/delhi-jobs/'],
  ['Bihar Jobs', '/bihar-jobs/'],
  ['Madhya Pradesh Jobs', '/mp-jobs/'],
  ['All India Jobs', '/all-india-jobs/']
]

function AdSpace() {
  return <div className="ad-space">Advertisement</div>
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const page = pages[path] || pages['/']
  const [language, setLanguage] = useState('hi')

  return (
    <div className="site">
      <div className="top-strip">
        <span>URL36.com – Government Jobs & Exam Updates</span>
        <button onClick={() => setLanguage(language === 'hi' ? 'en' : 'hi')}>
          {language === 'hi' ? 'English' : 'हिन्दी'}
        </button>
      </div>

      <header className="header">
        <a className="brand" href="/">
          <span className="brand-name">URL36</span>
          <span className="brand-sub">JOBS • RESULTS • ADMISSIONS</span>
        </a>
        <div className="header-note">सरकारी नौकरी और परीक्षा की जानकारी</div>
      </header>

      <nav className="nav">
        {nav.map(([label, url]) => (
          <a key={url} href={url}>{label}</a>
        ))}
      </nav>

      <main className="container">
        <AdSpace />

        <div className="breadcrumb">
          <a href="/">Home</a> / {page.title}
        </div>

        <section className="page-heading">
          <h1>{language === 'hi' && path === '/' ? 'सरकारी नौकरी और परीक्षा अपडेट' : page.title}</h1>
          <p>{page.intro}</p>
        </section>

        {path === '/' ? (
          <div className="home-grid">
            <section className="main-content">
              {page.sections.map(([title, description]) => (
                <article className="info-card" key={title}>
                  <h2>{title}</h2>
                  <p>{description}</p>
                  <a href={
                    title === 'Latest Government Jobs' ? '/latest-jobs/' :
                    title === 'Results' ? '/results/' :
                    title === 'Admit Cards' ? '/admit-card/' :
                    title === 'Answer Keys' ? '/answer-key/' :
                    title === 'Admissions' ? '/admissions/' : '/syllabus/'
                  }>View Details →</a>
                </article>
              ))}
            </section>

            <aside className="sidebar">
              <h2>Important Links</h2>
              {quickLinks.map(([label, url]) => <a key={url} href={url}>{label}</a>)}
              <h2>State-wise Jobs</h2>
              <a href="/haryana-jobs/">Haryana Jobs</a>
              <a href="/up-jobs/">Uttar Pradesh Jobs</a>
              <a href="/rajasthan-jobs/">Rajasthan Jobs</a>
              <a href="/delhi-jobs/">Delhi Jobs</a>
              <a href="/bihar-jobs/">Bihar Jobs</a>
              <a href="/mp-jobs/">Madhya Pradesh Jobs</a>
              <a href="/all-india-jobs/">All India Jobs</a>
              <p className="small-note">भर्ती की जानकारी आधिकारिक नोटिफिकेशन से सत्यापित करें।</p>
            </aside>
          </div>
        ) : (
          <section className="detail-content">
            {page.sections.map(([title, description]) => (
              <article className="info-card" key={title}>
                <h2>{title}</h2>
                <p>{description}</p>
              </article>
            ))}
            {!['/about-us', '/contact-us', '/privacy-policy', '/disclaimer'].includes(path) && (
              <div className="empty-state">
                <h2>अभी कोई सत्यापित अपडेट उपलब्ध नहीं है</h2>
                <p>नई जानकारी प्रकाशित होने पर यहाँ अपडेट किया जाएगा। आवेदन करने से पहले आधिकारिक विभागीय नोटिस अवश्य पढ़ें।</p>
              </div>
            )}
          </section>
        )}

        <AdSpace />

        <section className="notice">
          <strong>महत्वपूर्ण सूचना:</strong> URL36 एक निजी सूचना पोर्टल है, सरकारी वेबसाइट नहीं। किसी भी भर्ती, रिजल्ट या परीक्षा की जानकारी संबंधित आधिकारिक वेबसाइट से सत्यापित करें।
        </section>
      </main>

      <footer className="footer">
        <div className="footer-brand">URL36.com</div>
        <p>Government Jobs • Results • Admit Cards • Admissions</p>
        <div className="footer-links">
          <a href="/about-us/">About Us</a>
          <a href="/contact-us/">Contact Us</a>
          <a href="/privacy-policy/">Privacy Policy</a>
          <a href="/disclaimer/">Disclaimer</a>
        </div>
        <p className="copyright">© 2026 URL36. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default App
