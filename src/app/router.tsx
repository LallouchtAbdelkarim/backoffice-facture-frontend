import { createBrowserRouter, Link } from 'react-router-dom'
import { lazy } from 'react'
import { Compass, Construction, Lock, type LucideIcon } from 'lucide-react'
import { AuthLayout } from '../layouts/AuthLayout'
import { BackofficeLayout } from '../layouts/BackofficeLayout'
import { HomeRedirect, RequireAuth, RequirePermission } from '../features/auth/RouteGuards'
import { PasswordPage } from '../features/auth/PasswordPage'
import { MfaReturnPage } from '../features/auth/MfaReturnPage'
const LoginPage = lazy(() => import('../features/auth/LoginPage').then(module => ({ default: module.LoginPage })))
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage').then(module => ({ default: module.DashboardPage })))
const CampaignListPage = lazy(() => import('../features/campaigns/CampaignListPage').then(module => ({ default: module.CampaignListPage })))
const CampaignFormPage = lazy(() => import('../features/campaigns/CampaignFormPage').then(module => ({ default: module.CampaignFormPage })))
const CampaignDetailPage = lazy(() => import('../features/campaigns/CampaignDetailPage').then(module => ({ default: module.CampaignDetailPage })))
const SmsPage = lazy(() => import('../features/sms/SmsPage').then(module => ({ default: module.SmsPage })))
const TemplatesPage = lazy(() => import('../features/templates/TemplatesPage').then(module => ({ default: module.TemplatesPage })))
const EmailsPage = lazy(() => import('../features/emails/EmailsPage').then(module => ({ default: module.EmailsPage })))
const SmsSettingsPage = lazy(() => import('../features/settings/SmsSettingsPage').then(module => ({ default: module.SmsSettingsPage })))
const EmailSettingsPage = lazy(() => import('../features/settings/EmailSettingsPage').then(module => ({ default: module.EmailSettingsPage })))
const UsersPage = lazy(() => import('../features/users/UsersPage').then(module => ({ default: module.UsersPage })))
const ProfilesPage = lazy(() => import('../features/users/ProfilesPage').then(module => ({ default: module.ProfilesPage })))
const AuditPage = lazy(() => import('../features/audit/AuditPage').then(module => ({ default: module.AuditPage })))
import type { Permission } from '../types/domain'

// Only these modules are connected to the API. The others show a placeholder.
const connected:string[]=['users.read','profiles.read','audit.read','sms_settings.read','email_settings.read','sms_templates.read','email_templates.read','campaigns.read','campaigns.create','campaigns.update','sms.read','email.read','dashboard.read']
function protectedPage(permission:Permission | string,element:React.ReactNode) { return {element:<RequirePermission permission={permission}/>,children:[{index:true,element: connected.includes(permission) ? element : <MessagePage icon={Construction} title="Module en préparation" message="La connexion et le module Agents sont disponibles. Ce module sera connecté ultérieurement."/>}]} }
function MessagePage({title,message,icon:Icon=Compass,standalone=false}:{title:string;message:string;icon?:LucideIcon;standalone?:boolean}) { return <div className={`message-page ${standalone?'message-page-standalone':''}`}><span className="message-page-icon"><Icon size={24} aria-hidden="true"/></span><h1>{title}</h1><p>{message}</p><Link className="btn btn-primary" to="/">Retour à l’accueil</Link></div> }
export const router=createBrowserRouter([
  {path:'/',element:<HomeRedirect/>},
  {path:'/connexion',element:<AuthLayout/>,children:[{index:true,element:<LoginPage/>}]},
  {path:'/changer-mot-de-passe',element:<AuthLayout/>,children:[{index:true,element:<PasswordPage/>}]},
  {path:'/mfa/retour',element:<AuthLayout/>,children:[{index:true,element:<MfaReturnPage/>}]},
  {element:<RequireAuth/>,children:[{element:<BackofficeLayout/>,children:[
    {path:'/dashboard',...protectedPage('dashboard.read',<DashboardPage/>)},
    {path:'/campagnes',...protectedPage('campaigns.read',<CampaignListPage/>)},
    {path:'/campagnes/nouvelle',...protectedPage('campaigns.create',<CampaignFormPage/>)},
    {path:'/campagnes/:campaignId',...protectedPage('campaigns.read',<CampaignDetailPage/>)},
    {path:'/campagnes/:campaignId/modifier',...protectedPage('campaigns.update',<CampaignFormPage/>)},
    {path:'/sms',...protectedPage('sms.read',<SmsPage/>)},
    {path:'/emails',...protectedPage('email.read',<EmailsPage/>)},
    {path:'/modeles/sms',...protectedPage('sms_templates.read',<TemplatesPage channel="sms"/>)},
    {path:'/modeles/email',...protectedPage('email_templates.read',<TemplatesPage channel="email"/>)},
    {path:'/parametres/sms',...protectedPage('sms_settings.read',<SmsSettingsPage/>)},
    {path:'/parametres/email',...protectedPage('email_settings.read',<EmailSettingsPage/>)},
    {path:'/utilisateurs',...protectedPage('users.read',<UsersPage/>)},
    {path:'/utilisateurs/profils',...protectedPage('profiles.read',<ProfilesPage/>)},
    {path:'/agents',...protectedPage('users.read',<UsersPage/>)},
    {path:'/audit',...protectedPage('audit.read',<AuditPage/>)},
    {path:'/acces-refuse',element:<MessagePage icon={Lock} title="Accès refusé" message="Votre profil ne dispose pas de cette permission."/>},
  ]}]},
  {path:'*',element:<MessagePage standalone title="Page introuvable" message="Cette adresse ne correspond à aucune page."/>},
])
