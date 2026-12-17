import { Outlet } from 'react-router-dom'
import { FileText, MessageSquareText } from 'lucide-react'
import './auth-layout.css'

export function AuthLayout() {
  return <main className="login-shell">
    <div className="login-frame">
      <section className="login-art" aria-label="Plage de Legzira, région de Sidi Ifni">
        <div className="login-art-copy">
          <img className="login-logo" src="/srm-logo.png" alt="SRM Guelmim Oued Noun" />
          <div className="login-art-bottom">
            <span className="login-art-kicker">BACKOFFICE FACTURES</span>
            <h1>Vos factures.<br />Une gestion claire.</h1>
            <p>Pilotez vos campagnes de facturation et gardez le suivi des notifications à portée de main.</p>
            <div className="login-feature-list" aria-label="Fonctionnalités">
              <span><FileText size={17} aria-hidden="true" /> Campagnes de facturation</span>
              <span><MessageSquareText size={17} aria-hidden="true" /> Suivi des SMS</span>
            </div>
            <span className="login-region">Guelmim · Sidi Ifni · Tan-Tan · Assa-Zag</span>
          </div>
        </div>
      </section>
      <div className="login-content"><Outlet /></div>
    </div>
  </main>
}
