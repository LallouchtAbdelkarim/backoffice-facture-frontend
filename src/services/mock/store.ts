import type { Audit, Campaign, CampaignStatus, Invoice, Permission, Settings, Sms, Template, User } from '../../types/domain'

const now = () => new Date().toISOString()
const allPermissions: Permission[] = ['dashboard.read','campaign.read','campaign.write','campaign.validate','campaign.execute','sms.read','templates.manage','settings.manage','users.manage','audit.read']
export const demoAccounts = [
  { email: 'admin@demo.test', password: 'demo1234', label: 'Administration', permissions: allPermissions },
  { email: 'gestion@demo.test', password: 'demo1234', label: 'Gestion campagnes', permissions: allPermissions.filter(p => p !== 'campaign.validate' && p !== 'users.manage' && p !== 'settings.manage') },
  { email: 'lecture@demo.test', password: 'demo1234', label: 'Lecture seule', permissions: allPermissions.filter(p => p.endsWith('.read')) },
]
export const invoices: Invoice[] = Array.from({ length: 24 }, (_, i) => ({ id: `F${i+1}`, reference: `FAC-2026-${String(i+1).padStart(4,'0')}`, customer: ['Amina Benali','Karim El Fassi','Salma Idrissi','Youssef Amrani'][i%4], agency: ['Centre','Nord','Sud'][i%3], date: `2026-11-${String(i%25+1).padStart(2,'0')}`, phone: i%7 === 0 ? undefined : `+21260000${String(i+1).padStart(4,'0')}`, amount: 180+i*23 }))
const initialCampaigns: Campaign[] = [
  { id:'c1',reference:'CMP-2026-001',name:'Factures de novembre',description:'Diffusion des factures du mois',agency:'Toutes les agences',from:'2026-11-01',to:'2026-11-30',status:'En cours',creator:'Administration',createdAt:'2026-12-01',templateId:'t1',invoiceIds:invoices.slice(0,12).map(x=>x.id) },
  { id:'c2',reference:'CMP-2026-002',name:'Rappel agence Nord',description:'Rappel des factures non consultées',agency:'Nord',from:'2026-11-01',to:'2026-11-30',status:'En pause',creator:'Gestion campagnes',createdAt:'2026-12-02',templateId:'t1',invoiceIds:invoices.filter(x=>x.agency==='Nord').map(x=>x.id) },
  { id:'c3',reference:'CMP-2026-003',name:'Préparation décembre',description:'Campagne en préparation',agency:'Toutes les agences',from:'2026-12-01',to:'2026-12-31',status:'Créée',creator:'Administration',createdAt:'2026-12-05',templateId:'t1',invoiceIds:invoices.slice(10,16).map(x=>x.id) },
  { id:'c4',reference:'CMP-2026-004',name:'Agence Sud',description:'Envoi programmé',agency:'Sud',from:'2026-11-01',to:'2026-11-30',status:'Programmée',creator:'Administration',createdAt:'2026-12-04',scheduledAt:'2026-12-20T09:00:00.000Z',templateId:'t1',invoiceIds:invoices.filter(x=>x.agency==='Sud').map(x=>x.id) },
  { id:'c5',reference:'CMP-2026-005',name:'Diffusion octobre',description:'Campagne terminée',agency:'Toutes les agences',from:'2026-10-01',to:'2026-10-31',status:'Terminée avec erreurs',creator:'Administration',createdAt:'2026-11-03',templateId:'t1',invoiceIds:invoices.slice(0,8).map(x=>x.id) },
  { id:'c6',reference:'CMP-2026-006',name:'Campagne annulée',description:'Exemple historique',agency:'Centre',from:'2026-10-01',to:'2026-10-31',status:'Annulée',creator:'Administration',createdAt:'2026-11-02',templateId:'t1',invoiceIds:[] },
  { id:'c7',reference:'CMP-2026-007',name:'Diffusion clôturée',description:'Exemple terminé',agency:'Centre',from:'2026-10-01',to:'2026-10-31',status:'Terminée',creator:'Administration',createdAt:'2026-11-01',templateId:'t1',invoiceIds:invoices.slice(0,4).map(x=>x.id) },
  { id:'c8',reference:'CMP-2026-008',name:'Validation en attente de lancement',description:'Exemple validé',agency:'Nord',from:'2026-11-01',to:'2026-11-30',status:'Validée',creator:'Administration',createdAt:'2026-12-06',templateId:'t1',invoiceIds:invoices.slice(4,8).map(x=>x.id) },
]
const initialSms: Sms[] = [
  {id:'s1',campaignId:'c1',invoiceRef:'FAC-2026-0002',phone:'•••• 0002',type:'Notification',date:'2026-12-09',status:'Livré',attempts:1,providerRef:'DEMO-101'},
  {id:'s2',campaignId:'c1',invoiceRef:'FAC-2026-0003',phone:'•••• 0003',type:'Notification',date:'2026-12-09',status:'Accepté fournisseur',attempts:1,providerRef:'DEMO-102'},
  {id:'s3',campaignId:'c1',invoiceRef:'FAC-2026-0004',phone:'•••• 0004',type:'Notification',date:'2026-12-09',status:'Résultat inconnu',attempts:1},
  {id:'s4',campaignId:'c2',invoiceRef:'FAC-2026-0005',phone:'•••• 0005',type:'Notification',date:'2026-12-08',status:'Échoué',attempts:2},
  {id:'s5',invoiceRef:'FAC-2026-0006',phone:'•••• 0006',type:'Vérification',date:'2026-12-08',status:'Livré',attempts:1,providerRef:'DEMO-105'},
  {id:'s6',campaignId:'c8',invoiceRef:'FAC-2026-0007',phone:'•••• 0007',type:'Notification',date:'2026-12-08',status:'En attente',attempts:0},
  {id:'s7',campaignId:'c1',invoiceRef:'FAC-2026-0008',phone:'•••• 0008',type:'Notification',date:'2026-12-09',status:'En cours',attempts:1},
]
const initialTemplates: Template[] = [
  {id:'t1',channel:'SMS',name:'Notification facture',usage:'Notification facture',body:'Bonjour {nom}, votre facture {reference} est disponible : {lien}',active:true},
  {id:'t2',channel:'SMS',name:'Vérification',usage:'Vérification',body:'Votre code de vérification : {code}',active:true},
  {id:'t3',channel:'Email',name:'Avis de facture',usage:'Information',subject:'Votre facture {reference}',body:'Bonjour {nom},\nVotre facture {reference} est disponible via {lien}.',text:'Bonjour {nom}, votre facture est disponible.',active:true},
]
type Data = { campaigns: Campaign[]; sms: Sms[]; users: User[]; templates: Template[]; audit: Audit[]; smsSettings: Settings; emailSettings: Settings }
const initial: Data = { campaigns: initialCampaigns, sms: initialSms, templates: initialTemplates, users: [
  {id:'u1',name:'Administrateur',email:'admin@demo.test',roles:['Administration'],permissions:allPermissions,active:true,createdAt:'2026-10-01'},
  {id:'u2',name:'Gestionnaire',email:'gestion@demo.test',roles:['Gestion'],permissions:demoAccounts[1].permissions,active:true,createdAt:'2026-10-02'},
  {id:'u3',name:'Observateur',email:'lecture@demo.test',roles:['Lecture'],permissions:demoAccounts[2].permissions,active:true,createdAt:'2026-10-03'},
], audit: [{id:'a1',date:'2026-12-09T08:30:00Z',actor:'Administration',action:'Lancement',resource:'CMP-2026-001',result:'En cours'}], smsSettings: {url:'https://sms.demo.invalid',auth:'Jeton',sender:'REGIE',timeout:15,rate:20,host:'',port:0,security:'',username:'',fromEmail:'',fromName:'',replyTo:'',hasSecret:true,lastTest:''}, emailSettings:{url:'',auth:'Identifiant',sender:'',timeout:15,rate:0,host:'smtp.demo.invalid',port:587,security:'STARTTLS',username:'demo',fromEmail:'factures@demo.invalid',fromName:'Régie',replyTo:'',hasSecret:true,lastTest:''} }
const data: Data = structuredClone(initial)
export function getDemoUser(email: string) { return data.users.find(user => user.email === email) }
const delay = () => new Promise(resolve => setTimeout(resolve, 180))
export const mock = {
  async list<K extends keyof Data>(key: K): Promise<Data[K]> { await delay(); return structuredClone(data[key]) },
  async getCampaign(id: string) { await delay(); return structuredClone(data.campaigns.find(x=>x.id===id)) },
  async saveCampaign(value: Omit<Campaign,'id'|'reference'|'createdAt'> & {id?:string}, actor:string) { await delay(); const existing=data.campaigns.find(x=>x.id===value.id); if(existing) { if(existing.status!=='Créée') throw new Error('Seule une campagne créée peut être modifiée.'); Object.assign(existing,value); this.audit(actor,'Modification',existing.reference,existing.status); return structuredClone(existing) } const campaign:Campaign={...value,id:crypto.randomUUID(),reference:`CMP-2026-${String(data.campaigns.length+1).padStart(3,'0')}`,createdAt:now().slice(0,10)}; data.campaigns.unshift(campaign); this.audit(actor,'Création',campaign.reference,campaign.status); return structuredClone(campaign) },
  async transition(id:string,status:CampaignStatus,actor:string,scheduledAt?:string) { await delay(); const c=data.campaigns.find(x=>x.id===id); if(!c) throw new Error('Campagne introuvable.'); const allowed:Record<CampaignStatus,CampaignStatus[]>={'Créée':['Validée'],'Validée':['Programmée','En cours'],'Programmée':['Validée','En cours'],'En cours':['En pause','Terminée','Terminée avec erreurs'],'En pause':['En cours'],'Terminée':[],'Terminée avec erreurs':[],'Annulée':[]}; if(!allowed[c.status].includes(status)) throw new Error('Transition non autorisée.'); c.status=status; c.scheduledAt= status==='Programmée'?scheduledAt:undefined; this.audit(actor,'Changement de statut',c.reference,status); if(status==='En cours') runCampaign(c.id); return structuredClone(c) },
  async saveUser(user:User,actor:string) { await delay(); const existing=data.users.find(x=>x.id===user.id); if(existing) Object.assign(existing,user); else data.users.unshift({...user,id:crypto.randomUUID(),createdAt:now().slice(0,10)}); this.audit(actor,existing?'Modification utilisateur':'Création utilisateur',user.email,'Succès') },
  async saveTemplate(t:Template,actor:string) { await delay(); const existing=data.templates.find(x=>x.id===t.id); if(existing) Object.assign(existing,t); else data.templates.unshift({...t,id:crypto.randomUUID()}); this.audit(actor,existing?'Modification modèle':'Création modèle',t.name,'Succès') },
  async saveSettings(key:'smsSettings'|'emailSettings',settings:Settings,actor:string) { await delay(); data[key]={...settings,hasSecret:settings.hasSecret}; this.audit(actor,'Modification paramètres',key==='smsSettings'?'SMS':'Email','Succès') },
  async testSettings(key:'smsSettings'|'emailSettings',actor:string) { await delay(); data[key].lastTest=`Simulation réussie le ${new Date().toLocaleString('fr-FR')}`; this.audit(actor,'Test simulé',key==='smsSettings'?'SMS':'Email','Succès'); return data[key].lastTest },
  audit(actor:string,action:string,resource:string,result:string) { data.audit.unshift({id:crypto.randomUUID(),date:now(),actor,action,resource,result}) },
}
const timers = new Map<string,ReturnType<typeof setTimeout>>()
const scheduledPending = new Set<string>()
const scheduleTimer = setInterval(() => {
  for (const campaign of data.campaigns) {
    if (campaign.status !== 'Programmée' || !campaign.scheduledAt || Date.parse(campaign.scheduledAt) > Date.now() || scheduledPending.has(campaign.id)) continue
    scheduledPending.add(campaign.id)
    void mock.transition(campaign.id, 'En cours', 'Système').finally(() => scheduledPending.delete(campaign.id))
  }
}, 1000)
function runCampaign(id: string) {
  if (timers.has(id)) return
  const campaign = data.campaigns.find(item => item.id === id)
  if (!campaign) return
  const used = new Set(data.sms.filter(item => item.campaignId === id).map(item => item.invoiceRef))
  const next = campaign.invoiceIds.map(invoiceId => invoices.find(item => item.id === invoiceId)).find(invoice => invoice?.phone && !used.has(invoice.reference))
  if (!next) {
    const missingPhone = campaign.invoiceIds.some(invoiceId => !invoices.find(invoice => invoice.id === invoiceId)?.phone)
    const smsError = data.sms.some(item => item.campaignId === id && (item.status === 'Échoué' || item.status === 'Résultat inconnu'))
    campaign.status = missingPhone || smsError ? 'Terminée avec erreurs' : 'Terminée'
    mock.audit('Système', 'Fin de campagne', campaign.reference, campaign.status)
    return
  }
  const timer = setTimeout(() => {
    timers.delete(id)
    if (campaign.status !== 'En cours') return
    data.sms.unshift({ id: crypto.randomUUID(), campaignId: id, invoiceRef: next.reference, phone: `•••• ${next.phone!.slice(-4)}`, type: 'Notification', date: now().slice(0, 10), status: 'Accepté fournisseur', attempts: 1, providerRef: `DEMO-${Date.now()}` })
    runCampaign(id)
  }, 1200)
  timers.set(id, timer)
}
export function stopSimulation() { clearInterval(scheduleTimer); for(const timer of timers.values()) clearTimeout(timer); timers.clear() }
if(import.meta.hot) import.meta.hot.dispose(stopSimulation)
