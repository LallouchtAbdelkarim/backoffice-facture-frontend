import type { VariableInfo } from '../../services/api/types'
import { isHtml, renderPreview } from './templateText'

/** Subject + body of an e-mail with example data. An HTML body is shown in a sandboxed frame: no script, no navigation. */
export function EmailPreview({ subject, body, variables }: { subject: string; body: string; variables: VariableInfo[] }) {
  const html = isHtml(body)
  const subjectText = renderPreview(subject, variables)
  return <div className="email-preview">
    <div className="email-preview-subject">{subjectText || <span className="template-preview-empty">Objet</span>}</div>
    {!body.trim() ? <div className="email-preview-body"><span className="template-preview-empty">Votre message apparaîtra ici.</span></div>
      : html ? <iframe className="email-preview-frame" title="Aperçu e-mail" sandbox="" srcDoc={`<base target="_blank"><style>body{font-family:Arial,sans-serif;font-size:14px;color:#333;margin:12px}</style>${renderPreview(body, variables, true)}`} />
      : <div className="email-preview-body">{renderPreview(body, variables)}</div>}
  </div>
}
