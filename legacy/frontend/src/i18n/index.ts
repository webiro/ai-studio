import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fa from './fa'
import en from './en'

const saved = localStorage.getItem('lang') || 'fa'

i18n.use(initReactI18next).init({
  resources: { fa: { translation: fa }, en: { translation: en } },
  lng: saved,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export function applyDirection(lang: string) {
  const dir = lang === 'fa' ? 'rtl' : 'ltr'
  document.documentElement.lang = lang
  document.documentElement.dir = dir
}

applyDirection(saved)
i18n.on('languageChanged', applyDirection)

export default i18n
