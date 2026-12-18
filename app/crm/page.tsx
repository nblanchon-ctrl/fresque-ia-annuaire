'use client'
import { useEffect, useState, useRef } from 'react'
import { useLanguage } from '@/lib/i18n'
import { createClient } from '@/lib/supabase'
import Link from 'next/link'
import { sendNotification } from '@/lib/sendNotification'
import Icon from '@/app/components/Icon'
import Avatar from '@/app/components/Avatar'

const SECTEURS = [
  'Agriculture & Agroalimentaire','Collectivités & Service public','Défense & Sécurité',
  'Education & Formation','Energie','Finance & Assurance','Immobilier & Construction',
  'Industrie & Manufacturing','Juridique & Conseil','Luxe & Mode','Médias & Communication',
  'Numérique & Tech','Pharmaceutique','Recherche & Enseignement supérieur','Retail & Commerce',
  'Santé','Syndicats & Associations','Tourisme & Hôtellerie','Transport & Mobilité','Autre',
]
const REGIONS = [
  'Auvergne-Rhône-Alpes','Bourgogne-Franche-Comté','Bretagne','Centre-Val de Loire',
  'Grand Est','Hauts-de-France','Île-de-France','Normandie','Nouvelle-Aquitaine',
  'Occitanie','Pays de la Loire',"Provence-Alpes-Côte d'Azur",'Europe','International','Autre',
]
const SIZES = [
  { key:'micro',        labelFr:'< 50 salariés',       labelEn:'< 50 employees',     short:'< 50' },
  { key:'pme',          labelFr:'50 – 500 salariés',   labelEn:'50 – 500 employees', short:'SME' },
  { key:'eti',          labelFr:'500 – 2000 salariés', labelEn:'500 – 2000 empl.',   short:'Mid' },
  { key:'grand_groupe', labelFr:'> 2000 salariés',     labelEn:'> 2000 employees',   short:'Large' },
]
const STATUS_COLORS: Record<string,{bg:string;color:string;labelFr:string;labelEn:string}> = {
  client:         {bg:'#D7FFB8',color:'#2B7400',labelFr:'Client ✓',labelEn:'Client ✓'},
  prospect_chaud: {bg:'#FFDFE0',color:'#CC0000',labelFr:'Prospect chaud 🔥',labelEn:'Hot prospect 🔥'},
}

type Animateur = {id:string;prenom:string;nom:string;photo_url:string|null;email:string}
type CRMClient = {
  id:string;name:string;logo_url:string|null;size:string|null
  secteur:string|null;region:string|null;tags:string[];status:string
  created_at:string;created_by:string|null;notes:string|null;referent_id:string|null
  animateur?:Animateur|null;referent?:Animateur|null
}

export default function CRMPage() {
  const supabase = createClient()
  const { lang } = useLanguage()
  const t2 = (fr: string, en: string) => lang === 'en' ? en : fr
  const [clients, setClients] = useState<CRMClient[]>([])
  const [loading, setLoading] = useState(true)
  const [me, setMe] = useState<Animateur|null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [animateurs, setAnimateurs] = useState<Animateur[]>([])
  const [search, setSearch] = useState('')
  const [filterSize, setFilterSize] = useState('')
  const [filterSecteur, setFilterSecteur] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showStatusPopup, setShowStatusPopup] = useState(false)
  const [newClientId, setNewClientId] = useState<string|null>(null)
  const [form, setForm] = useState({name:'',size:'',secteur:'',secteurAutre:'',region:'',regionAutre:'',tags:'',notes:''})
  const [referentId, setReferentId] = useState('')
  const [logoFile, setLogoFile] = useState<File|null>(null)
  const [logoPreview, setLogoPreview] = useState('')
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(()=>{
    Promise.all([supabase.auth.getUser(), supabase.from('animateurs').select('*')])
      .then(async([{data:{user}},{data:anis}])=>{
        const all=(anis||[]) as Animateur[]
        setAnimateurs(all)
        if(user){
          const myAni=all.find(a=>a.id===user.id)||null
          setMe(myAni)
          const {data:ad}=await supabase.from('animateurs').select('is_admin').eq('id',user.id).single()
          setIsAdmin(ad?.is_admin||false)
        }
        await loadClients(all)
        setLoading(false)
      })
  },[])

  async function loadClients(anis?:Animateur[]){
    const list=anis||animateurs
    const {data}=await supabase.from('crm_clients').select('*').order('created_at',{ascending:false})
    setClients((data||[]).map(c=>({...c,animateur:list.find(a=>a.id===c.created_by)||null,referent:list.find(a=>a.id===c.referent_id)||null})))
  }

  async function handleLogoChange(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0]
    if(!file) return
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  async function handleCreate(){
    if(!form.name.trim()||!me) return
    setSaving(true)
    let logo_url:string|null=null
    if(logoFile){
      const ext=logoFile.name.split('.').pop()
      const path=`logos/${Date.now()}.${ext}`
      const {error:upErr}=await supabase.storage.from('crm-logos').upload(path,logoFile,{upsert:true})
      if(!upErr){
        const {data:urlData}=supabase.storage.from('crm-logos').getPublicUrl(path)
        logo_url=urlData.publicUrl||null
      }
    }
    const finalSecteur=form.secteur==='Autre'&&form.secteurAutre.trim()
      ? `Autre — ${form.secteurAutre.trim()}` : form.secteur||null
    const tags=form.tags.split(',').map(t=>t.trim()).filter(Boolean)
    const {data,error}=await supabase.from('crm_clients').insert({
      name:form.name.trim(),logo_url,size:form.size||null,
      secteur:finalSecteur,region:form.region==='Autre'&&form.regionAutre.trim()?`Autre — ${form.regionAutre.trim()}`:form.region||null,
      tags,notes:form.notes.trim()||null,status:'prospect_chaud',created_by:me.id,referent_id:referentId||me.id,
    }).select().single()
    setSaving(false)
    if(!error&&data){
      await sendNotification({type:'crm',titre:`Nouvelle fiche, ${data.name}`,contenu:`Ajoutée par ${me.nom}`,lien:`/crm/clients/${data.id}`})
      setNewClientId(data.id)
      setShowModal(false)
      setShowStatusPopup(true)
      setForm({name:'',size:'',secteur:'',secteurAutre:'',region:'',regionAutre:'',tags:'',notes:''})
      setReferentId('')
      setLogoFile(null);setLogoPreview('')
    }
  }

  async function setClientStatus(status:string){
    if(!newClientId) return
    await supabase.from('crm_clients').update({status}).eq('id',newClientId)
    setShowStatusPopup(false);setNewClientId(null)
    await loadClients()
  }

  async function deleteClient(e:React.MouseEvent,id:string){
    e.stopPropagation()
    if(!confirm('Supprimer ce client ?')) return
    await supabase.from('crm_clients').delete().eq('id',id)
    setClients(c=>c.filter(x=>x.id!==id))
  }

  const filtered=clients.filter(c=>{
    const q=search.toLowerCase()
    return (!q||c.name.toLowerCase().includes(q)||(c.tags||[]).some(t=>t.toLowerCase().includes(q))||(c.secteur||'').toLowerCase().includes(q))
      &&(!filterSize||c.size===filterSize)
      &&(!filterSecteur||(c.secteur||'').includes(filterSecteur))
  })

  if(loading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh',color:'#666A70'}}>Chargement…</div>

  return (
    <div className="crm-responsive-root" style={{minHeight:'100vh',background:'#F7F7F7'}}>
      <style>{`
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes popIn{0%{transform:scale(0.85);opacity:0}100%{transform:scale(1);opacity:1}}
        .crm-responsive-root{min-width:0;overflow-x:clip}
        .crm-responsive-root *{box-sizing:border-box}
        @media(max-width:680px){
          .crm-responsive-header{height:auto!important;min-height:56px;flex-wrap:wrap;gap:10px;padding:10px 0}
          .crm-responsive-actions{width:100%;flex-wrap:wrap;gap:8px}
          .crm-responsive-actions>a,.crm-responsive-actions>button{flex:1 1 130px;text-align:center;white-space:normal;min-height:40px}
          .crm-responsive-grid{grid-template-columns:minmax(0,1fr)!important}
          .crm-responsive-root input,.crm-responsive-root select,.crm-responsive-root textarea{max-width:100%}
        }
        .crm-card{transition:all .2s;cursor:pointer}
        .crm-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.12)!important}
      `}</style>

      <div className="page">
        <header className="page-head">
          <div><h1>{t2('CRM partagé','Shared CRM')}</h1><p>{t2('Qui suit quoi, en un coup d’œil.','Who follows what, at a glance.')}</p></div>
          <button type="button" className="btn btn-primary" onClick={()=>setShowModal(true)}><Icon name="plus" size={18}/>{t2('Nouveau client','New client')}</button>
        </header>

        <div className="toolbar">
          <div className="search"><Icon name="search"/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} aria-label={t2('Rechercher par nom, secteur, tags…','Search by name, sector, tags…')} placeholder={t2('Rechercher par nom, secteur, tags…','Search by name, sector, tags…')}/></div>
          <select aria-label={t2('Taille','Size')} value={filterSize} onChange={e=>setFilterSize(e.target.value)}>
            <option value="">{t2('Toutes les tailles','All sizes')}</option>
            {SIZES.map(z=><option key={z.key} value={z.key}>{lang==='en'?z.labelEn:z.labelFr}</option>)}
          </select>
          <select aria-label={t2('Secteur','Sector')} value={filterSecteur} onChange={e=>setFilterSecteur(e.target.value)}>
            <option value="">{t2('Tous les secteurs','All sectors')}</option>
            {SECTEURS.filter(x=>x!=='Autre').map(x=><option key={x} value={x}>{x}</option>)}
          </select>
        </div>

        <div className="lanes">
          {[
            {key:'prospect',hot:true,title:t2('Prospects chauds','Hot prospects'),list:filtered.filter(c=>c.status!=='client')},
            {key:'client',hot:false,title:t2('Clients','Clients'),list:filtered.filter(c=>c.status==='client')},
          ].map(lane=>(
            <section key={lane.key} className={lane.hot?'lane hot':'lane'}>
              <div className={lane.hot?'lane-head hot':'lane-head'}><h2>{lane.title}</h2><span>{lane.list.length} {t2(lane.list.length>1?'fiches':'fiche',lane.list.length>1?'records':'record')}</span></div>
              {lane.list.length===0&&<p className="row-sub">{clients.length===0?t2('Ajoutez votre première fiche.','Add your first record.'):t2('Aucune fiche à afficher.','Nothing to show.')}</p>}
              <div className="lane-cards">
                {lane.list.map(client=>{
                  const sz=SIZES.find(x=>x.key===client.size)
                  const size=sz?(lang==='en'?sz.labelEn:sz.labelFr):''
                  const ref=client.referent||client.animateur
                  const canEdit=isAdmin||client.created_by===me?.id
                  return (
                    <article key={client.id} className="client">
                      <div className="client-top">
                        <span className="client-logo" aria-hidden="true">{client.logo_url&&client.logo_url.startsWith('http')?<img src={client.logo_url} alt="" onError={e=>{(e.target as HTMLImageElement).style.display='none'}}/>:client.name.trim()[0]?.toUpperCase()}</span>
                        <div style={{minWidth:0}}>
                          <h3><Link href={`/crm/clients/${client.id}`}>{client.name}</Link></h3>
                          <p className="client-sub">{[client.secteur,size].filter(Boolean).join(', ')}</p>
                        </div>
                      </div>
                      {client.notes&&<p className="client-note">{client.notes}</p>}
                      {(client.tags||[]).length>0&&<div style={{display:'flex',flexWrap:'wrap',gap:6}}>{client.tags.slice(0,3).map(tag=><span key={tag} className="chip">{tag}</span>)}</div>}
                      <div className="client-foot">
                        {ref&&<><Avatar id={ref.id} nom={ref.nom} photo={ref.photo_url} size={28}/><span>{ref.nom}</span></>}
                        {canEdit&&<button type="button" onClick={e=>deleteClient(e,client.id)}>{t2('Supprimer','Delete')}</button>}
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* MODAL CREATION */}
      {showModal&&(
        <div style={{position:'fixed',inset:0,zIndex:100,background:'rgba(0,0,0,0.6)',display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
          <div style={{background:'white',borderRadius:20,width:'100%',maxWidth:480,maxHeight:'92vh',overflowY:'auto',animation:'popIn .25s ease'}}>
            <div style={{padding:'18px 20px 0',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <h2 style={{fontSize:17,fontWeight:900,margin:0}}>{t2('Nouveau client','New client')}</h2>
              <button onClick={()=>setShowModal(false)} style={{background:'none',border:'none',fontSize:22,cursor:'pointer',color:'#666A70'}}>✕</button>
            </div>
            <div style={{padding:20,display:'flex',flexDirection:'column',gap:13}}>
              {/* Logo */}
              <div style={{display:'flex',alignItems:'center',gap:14}}>
                <div onClick={()=>fileRef.current?.click()} style={{width:68,height:68,borderRadius:14,border:'2px dashed #CCC',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',overflow:'hidden',flexShrink:0,background:'#F8F8F8'}}>
                  {logoPreview?<img src={logoPreview} style={{width:'100%',height:'100%',objectFit:'contain',padding:4}}/>:<span style={{fontSize:26}}>🏢</span>}
                </div>
                <div>
                  <div style={{fontSize:13,fontWeight:600,marginBottom:4}}>{t2('Logo','Logo')}<span style={{fontWeight:400,color:'#666A70'}}>{t2('(optionnel)','(optional)')}</span></div>
                  <button onClick={()=>fileRef.current?.click()} style={{padding:'6px 14px',borderRadius:8,border:'1.5px solid #E5E5E5',background:'white',fontSize:12,cursor:'pointer'}}>
                    {logoFile?'✓ '+logoFile.name.slice(0,18)+'…':t2('Choisir une image','Choose an image')}
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleLogoChange}/>
                </div>
              </div>
              <div>
                <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:5}}>Nom *</label>
                <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder={t2('Ex : Renault, AXA, CHU Lyon…','E.g. Renault, AXA, Lyon Hospital…')}
                  style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:14,boxSizing:'border-box',outline:'none'}}/>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                <div>
                  <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:5}}>Taille</label>
                  <select value={form.size} onChange={e=>setForm({...form,size:e.target.value})}
                    style={{width:'100%',padding:'10px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:13,boxSizing:'border-box'}}>
                    <option value="">Sélectionner</option>
                    {SIZES.map(s=><option key={s.key} value={s.key}>{(lang==='en'?s.labelEn:s.labelFr)||s.short}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:5}}>Secteur</label>
                  <select value={form.secteur} onChange={e=>setForm({...form,secteur:e.target.value,secteurAutre:''})}
                    style={{width:'100%',padding:'10px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:13,boxSizing:'border-box'}}>
                    <option value="">Sélectionner</option>
                    {SECTEURS.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              {form.secteur==='Autre'&&(
                <div>
                  <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:5}}>{t2('Précisez le secteur','Specify the sector')}</label>
                  <input value={form.secteurAutre} onChange={e=>setForm({...form,secteurAutre:e.target.value})} placeholder={t2('Ex : Culture, Sports, ONG…','E.g. Culture, Sports, NGO…')}
                    style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:13,boxSizing:'border-box',outline:'none'}}/>
                </div>
              )}
              <div>
                <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:5}}>Région</label>
                <select value={form.region} onChange={e=>setForm({...form,region:e.target.value,regionAutre:''})}
                  style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:13,boxSizing:'border-box'}}>
                  <option value="">Sélectionner</option>
                  {REGIONS.map(r=><option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              {form.region==='Autre'&&(
                <div>
                  <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:5}}>{t2('Précisez la région','Specify the region')}</label>
                  <input value={form.regionAutre} onChange={e=>setForm({...form,regionAutre:e.target.value})} placeholder={t2('Ex : DOM-TOM, Maroc, Italie…','E.g. Overseas, Morocco, Italy…')}
                    style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:13,boxSizing:'border-box',outline:'none'}}/>
                </div>
              )}
              <div>
                <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:4}}>Tags <span style={{fontWeight:400,color:'#666A70'}}>{t2('(séparés par des virgules)','(comma-separated)')}</span></label>
                <input value={form.tags} onChange={e=>setForm({...form,tags:e.target.value})} placeholder={t2('Ex : innovation, RH, durabilité…','E.g. innovation, HR, sustainability…')}
                  style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:13,boxSizing:'border-box',outline:'none'}}/>
              </div>
              <div>
                <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:4}}>{t2('Note initiale','Initial note')}<span style={{fontWeight:400,color:'#666A70'}}>{t2('(visible par tous)','(visible to all)')}</span></label>
                <textarea value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder={t2('Contexte, historique, prochain contact…','Context, history, next contact…')} rows={3}
                  style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:13,boxSizing:'border-box',resize:'vertical',fontFamily:'inherit',outline:'none'}}/>
              </div>
              <div>
                <label style={{fontSize:13,fontWeight:600,display:'block',marginBottom:5}}>{t2('Référent','Contact person')}<span style={{fontWeight:400,color:'#666A70'}}>{t2('(par défaut : vous)','(default: you)')}</span></label>
                <select value={referentId} onChange={e=>setReferentId(e.target.value)}
                  style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #E5E5E5',fontSize:13,boxSizing:'border-box'}}>
                  <option value="">Moi — {me?.nom}</option>
                  {animateurs.filter(a=>a.id!==me?.id).map(a=>(
                    <option key={a.id} value={a.id}>{a.nom}</option>
                  ))}
                </select>
              </div>
              <button onClick={handleCreate} disabled={!form.name.trim()||saving}
                style={{padding:'14px',borderRadius:14,background:form.name.trim()?'#CC4C00':'#E5E5E5',color:form.name.trim()?'white':'#666A70',border:'none',fontWeight:800,fontSize:15,cursor:form.name.trim()?'pointer':'default'}}>
                {saving?t2('Enregistrement…','Saving…'):t2('Créer le client','Create client')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP STATUS */}
      {showStatusPopup&&(
        <div style={{position:'fixed',inset:0,zIndex:200,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
          <div style={{background:'white',borderRadius:24,padding:'32px 24px',maxWidth:380,width:'100%',textAlign:'center',animation:'popIn .3s ease'}}>
            <div style={{fontSize:48,marginBottom:12}}>🤝</div>
            <h3 style={{fontSize:18,fontWeight:900,marginBottom:8}}>{t2('Quel est le statut de ce client ?','What is the status of this client?')}</h3>
            <p style={{fontSize:13,color:'#666',lineHeight:1.6,marginBottom:24}}>{t2('Cette information est visible par toute la communauté.','This information is visible to the whole community.')}</p>
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              <button onClick={()=>setClientStatus('client')} style={{padding:'15px',borderRadius:14,background:'#D7FFB8',border:'2px solid #58CC02',color:'#2B7400',fontWeight:800,fontSize:15,cursor:'pointer'}}>
                Fresque déjà réalisée — Client
              </button>
              <button onClick={()=>setClientStatus('prospect_chaud')} style={{padding:'15px',borderRadius:14,background:'#FFDFE0',border:'2px solid #FF4B4B',color:'#CC0000',fontWeight:800,fontSize:15,cursor:'pointer'}}>
                Prospect chaud — En cours
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
 
