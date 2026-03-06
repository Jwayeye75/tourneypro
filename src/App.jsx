import { useState, useEffect, useCallback, useRef } from "react";

// ── SUPABASE ──────────────────────────────────────────────────
const SUPABASE_URL = "https://xbdcwtwbexjmspdgprgp.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhiZGN3dHdiZXhqbXNwZGdwcmdwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3OTgyMzQsImV4cCI6MjA4ODM3NDIzNH0.BakVgifHdPFklw_9dtma5W-iru4E1rcvtR3Bti7vnBo";

const sb = {
  h: { "Content-Type":"application/json","apikey":SUPABASE_ANON_KEY,"Authorization":`Bearer ${SUPABASE_ANON_KEY}` },
  ah: (t) => ({ "Content-Type":"application/json","apikey":SUPABASE_ANON_KEY,"Authorization":`Bearer ${t}` }),
  async signUp(email,password,fullName){
    const r=await fetch(`${SUPABASE_URL}/auth/v1/signup`,{method:"POST",headers:sb.h,body:JSON.stringify({email,password,data:{full_name:fullName}})});
    return r.json();
  },
  async signIn(email,password){
    const r=await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:"POST",headers:sb.h,body:JSON.stringify({email,password})});
    return r.json();
  },
  async signOut(token){ await fetch(`${SUPABASE_URL}/auth/v1/logout`,{method:"POST",headers:sb.ah(token)}); },
  async get(token,table,query=""){
    const r=await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`,{headers:token?sb.ah(token):sb.h});
    return r.json();
  },
  async post(token,table,body){
    const r=await fetch(`${SUPABASE_URL}/rest/v1/${table}`,{method:"POST",headers:{...sb.ah(token),"Prefer":"return=representation"},body:JSON.stringify(body)});
    return r.json();
  },
  async patch(token,table,id,body){
    const r=await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`,{method:"PATCH",headers:{...sb.ah(token),"Prefer":"return=representation"},body:JSON.stringify(body)});
    return r.json();
  },
  async del(token,table,id){ await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`,{method:"DELETE",headers:sb.ah(token)}); },
  async uploadLogo(token,file,path){
    await fetch(`${SUPABASE_URL}/storage/v1/object/team-logos/${path}`,{method:"POST",headers:{"apikey":SUPABASE_ANON_KEY,"Authorization":`Bearer ${token}`},body:file});
    return `${SUPABASE_URL}/storage/v1/object/public/team-logos/${path}`;
  }
};

// ── HELPERS ───────────────────────────────────────────────────
function slugify(name){ return name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+Math.random().toString(36).slice(2,6); }
function genGroups(n){ return Array.from({length:n},(_,i)=>String.fromCharCode(65+i)); }
function calcTable(teams,fixtures){
  const s={};
  teams.forEach(t=>{ s[t.id]={...t,played:0,won:0,drew:0,lost:0,gf:0,ga:0,form:[]}; });
  fixtures.filter(f=>f.played).forEach(f=>{
    const h=s[f.home_team_id],a=s[f.away_team_id];
    if(!h||!a)return;
    h.played++;a.played++;h.gf+=f.home_goals;h.ga+=f.away_goals;a.gf+=f.away_goals;a.ga+=f.home_goals;
    if(f.home_goals>f.away_goals){h.won++;h.form.push("W");a.lost++;a.form.push("L");}
    else if(f.home_goals<f.away_goals){a.won++;a.form.push("W");h.lost++;h.form.push("L");}
    else{h.drew++;h.form.push("D");a.drew++;a.form.push("D");}
  });
  return Object.values(s).sort((a,b)=>{
    const pa=a.won*3+a.drew,pb=b.won*3+b.drew;
    if(pa!==pb)return pb-pa;
    return(b.gf-b.ga)-(a.gf-a.ga);
  });
}
function roundRobin(teams,tournamentId,stage="group"){
  const fixtures=[];const list=[...teams];
  if(list.length%2!==0)list.push(null);
  const rounds=list.length-1;
  for(let r=0;r<rounds;r++){
    for(let i=0;i<list.length/2;i++){
      const home=list[i],away=list[list.length-1-i];
      if(home&&away)fixtures.push({tournament_id:tournamentId,home_team_id:home.id,away_team_id:away.id,played:false,stage,round:`GW${r+1}`});
    }
    list.splice(1,0,list.pop());
  }
  return fixtures;
}

// ── STYLES ────────────────────────────────────────────────────
const css = `
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&family=Teko:wght@400;500;600;700&family=Share+Tech+Mono&display=swap');

*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}

:root{
  --ink:#06080b;
  --deep:#0b0e14;
  --surface:#101419;
  --card:#161c24;
  --card2:#1c232e;
  --border:#232d3a;
  --border2:#2d3a4a;
  --gold:#d4a843;
  --gold2:#f0c060;
  --gold-glow:rgba(212,168,67,0.12);
  --gold-glow2:rgba(212,168,67,0.25);
  --green:#1db954;
  --green2:#25e067;
  --green-glow:rgba(29,185,84,0.12);
  --red:#e63946;
  --text:#e8edf5;
  --text2:#9ba8b8;
  --text3:#4a5668;
  --fd:'Bebas Neue',sans-serif;
  --fu:'Teko',sans-serif;
  --fb:'DM Sans',sans-serif;
  --fm:'Share Tech Mono',monospace;
}

html{scroll-behavior:smooth;}
body{background:var(--ink);color:var(--text);font-family:var(--fb);overflow-x:hidden;}
::-webkit-scrollbar{width:5px;}
::-webkit-scrollbar-track{background:var(--deep);}
::-webkit-scrollbar-thumb{background:var(--border2);border-radius:3px;}

/* ── NAV ── */
.nav{
  position:fixed;top:0;left:0;right:0;z-index:100;
  height:64px;
  display:flex;align-items:center;justify-content:space-between;
  padding:0 40px;
  background:rgba(6,8,11,0.85);
  backdrop-filter:blur(20px);
  border-bottom:1px solid rgba(255,255,255,0.04);
  transition:all 0.3s;
}
.nav.scrolled{background:rgba(6,8,11,0.97);box-shadow:0 4px 40px rgba(0,0,0,0.5);}
.nav-brand{display:flex;align-items:center;gap:12px;cursor:pointer;text-decoration:none;}
.nav-emblem{
  width:36px;height:36px;position:relative;
  background:linear-gradient(135deg,var(--gold),var(--green));
  clip-path:polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%);
  display:flex;align-items:center;justify-content:center;
  font-size:16px;flex-shrink:0;
  box-shadow:0 0 20px var(--gold-glow2);
}
.nav-wordmark{font-family:var(--fd);font-size:24px;letter-spacing:4px;
  background:linear-gradient(90deg,var(--gold2),var(--green2));
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;}
.nav-links{display:flex;gap:2px;align-items:center;}
.nav-btn{
  font-family:var(--fu);font-size:15px;font-weight:500;letter-spacing:2px;
  text-transform:uppercase;padding:7px 16px;cursor:pointer;
  color:var(--text2);border:1px solid transparent;background:none;
  transition:all 0.2s;border-radius:2px;
}
.nav-btn:hover{color:var(--text);border-color:var(--border2);}
.nav-btn.active{color:var(--gold);border-color:rgba(212,168,67,0.3);background:var(--gold-glow);}
.nav-actions{display:flex;gap:8px;align-items:center;}
.nav-user{font-family:var(--fm);font-size:10px;color:var(--text3);letter-spacing:2px;margin-right:4px;}

/* ── BUTTONS ── */
.btn{font-family:var(--fu);font-weight:600;letter-spacing:2px;text-transform:uppercase;
  border:none;cursor:pointer;transition:all 0.25s;display:inline-flex;align-items:center;gap:8px;
  position:relative;overflow:hidden;border-radius:2px;}
.btn::after{content:'';position:absolute;inset:0;background:rgba(255,255,255,0);transition:background 0.2s;}
.btn:hover::after{background:rgba(255,255,255,0.06);}

.btn-primary{background:linear-gradient(135deg,var(--gold),#b8892e);color:#000;padding:13px 28px;font-size:14px;
  box-shadow:0 4px 24px var(--gold-glow2);}
.btn-primary:hover{transform:translateY(-2px);box-shadow:0 8px 32px var(--gold-glow2);}
.btn-primary:disabled{opacity:0.5;cursor:not-allowed;transform:none;}

.btn-secondary{background:transparent;color:var(--text2);border:1px solid var(--border2);padding:13px 28px;font-size:14px;}
.btn-secondary:hover{color:var(--text);border-color:var(--text3);}

.btn-green{background:linear-gradient(135deg,var(--green),#158a3e);color:#fff;padding:11px 24px;font-size:13px;}
.btn-red{background:var(--red);color:#fff;padding:8px 16px;font-size:12px;}
.btn-ghost{background:rgba(255,255,255,0.04);color:var(--text2);border:1px solid var(--border);padding:8px 16px;font-size:12px;}
.btn-ghost:hover{background:rgba(255,255,255,0.08);}
.btn-sm{padding:7px 14px;font-size:12px;}
.btn-xs{padding:4px 10px;font-size:11px;}

/* ── HERO ── */
.hero-wrap{
  min-height:100vh;
  display:flex;flex-direction:column;
  position:relative;overflow:hidden;
}

.hero-bg{
  position:absolute;inset:0;
  background:
    radial-gradient(ellipse 80% 60% at 50% -10%, rgba(212,168,67,0.08) 0%, transparent 60%),
    radial-gradient(ellipse 60% 40% at 80% 80%, rgba(29,185,84,0.05) 0%, transparent 50%),
    linear-gradient(180deg, var(--ink) 0%, var(--deep) 100%);
}

.hero-grid{
  position:absolute;inset:0;
  background-image:
    linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px);
  background-size:60px 60px;
  mask-image:radial-gradient(ellipse 70% 70% at 50% 50%, black, transparent);
}

.hero-lines{position:absolute;inset:0;overflow:hidden;}
.hero-line{
  position:absolute;height:1px;
  background:linear-gradient(90deg,transparent,var(--gold),transparent);
  opacity:0;animation:scanline 6s ease-in-out infinite;
}
.hero-line:nth-child(1){top:30%;width:60%;left:20%;animation-delay:0s;}
.hero-line:nth-child(2){top:60%;width:40%;left:30%;animation-delay:2s;}
.hero-line:nth-child(3){top:80%;width:50%;left:25%;animation-delay:4s;}

@keyframes scanline{0%,100%{opacity:0;transform:scaleX(0);}50%{opacity:0.3;transform:scaleX(1);}}

.hero-content{
  position:relative;z-index:1;
  flex:1;display:flex;flex-direction:column;
  align-items:center;justify-content:center;
  text-align:center;padding:120px 24px 80px;
}

.hero-kicker{
  display:inline-flex;align-items:center;gap:10px;
  font-family:var(--fm);font-size:11px;letter-spacing:4px;
  color:var(--green2);border:1px solid rgba(29,185,84,0.25);
  padding:6px 18px;margin-bottom:32px;
  animation:riseIn 0.8s ease both;
}
.hero-kicker-dot{width:6px;height:6px;border-radius:50%;background:var(--green2);animation:blink 2s infinite;}
@keyframes blink{0%,100%{opacity:1;}50%{opacity:0.2;};}

.hero-title{
  font-family:var(--fd);
  font-size:clamp(72px,14vw,160px);
  line-height:0.85;letter-spacing:8px;
  margin-bottom:8px;
  animation:riseIn 0.8s 0.1s ease both;
}
.hero-title-line1{
  display:block;
  background:linear-gradient(160deg,#ffffff 0%,var(--gold2) 50%,var(--gold) 100%);
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;
}
.hero-title-line2{
  display:block;
  background:linear-gradient(160deg,var(--green2) 0%,var(--green) 100%);
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;
  font-size:0.6em;letter-spacing:12px;
}

.hero-divider{
  width:120px;height:1px;margin:28px auto;
  background:linear-gradient(90deg,transparent,var(--gold),transparent);
  animation:riseIn 0.8s 0.2s ease both;
}

.hero-sub{
  font-size:17px;color:var(--text2);max-width:520px;line-height:1.7;
  margin-bottom:40px;font-weight:300;
  animation:riseIn 0.8s 0.3s ease both;
}

.hero-actions{
  display:flex;gap:14px;flex-wrap:wrap;justify-content:center;
  margin-bottom:80px;
  animation:riseIn 0.8s 0.4s ease both;
}

.hero-features{
  display:grid;grid-template-columns:repeat(3,1fr);gap:1px;
  max-width:700px;width:100%;margin:0 auto;
  border:1px solid var(--border);
  animation:riseIn 0.8s 0.5s ease both;
}
.hero-feature{
  padding:24px 20px;background:var(--card);text-align:center;
  transition:background 0.3s;
}
.hero-feature:hover{background:var(--card2);}
.hero-feature-icon{font-size:24px;margin-bottom:10px;}
.hero-feature-title{font-family:var(--fu);font-size:16px;font-weight:600;letter-spacing:1px;margin-bottom:4px;}
.hero-feature-desc{font-size:12px;color:var(--text3);line-height:1.5;}

/* ── SECTIONS (homepage scroll) ── */
.section{padding:100px 40px;max-width:1100px;margin:0 auto;}
.section-full{padding:100px 0;background:var(--deep);border-top:1px solid var(--border);border-bottom:1px solid var(--border);}
.section-inner{max-width:1100px;margin:0 auto;padding:0 40px;}

.section-eyebrow{
  font-family:var(--fm);font-size:10px;letter-spacing:4px;
  color:var(--gold);text-transform:uppercase;margin-bottom:12px;
}
.section-heading{
  font-family:var(--fd);font-size:clamp(40px,5vw,64px);
  letter-spacing:4px;line-height:1;margin-bottom:20px;
}
.section-sub{font-size:16px;color:var(--text2);max-width:500px;line-height:1.7;}

.features-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:1px;margin-top:60px;}
.feature-card{
  background:var(--card);padding:32px;
  border:1px solid var(--border);
  transition:all 0.3s;position:relative;overflow:hidden;
}
.feature-card::before{
  content:'';position:absolute;top:0;left:0;right:0;height:2px;
  background:linear-gradient(90deg,transparent,var(--gold),transparent);
  opacity:0;transition:opacity 0.3s;
}
.feature-card:hover{background:var(--card2);border-color:var(--border2);}
.feature-card:hover::before{opacity:1;}
.feature-num{font-family:var(--fd);font-size:56px;color:var(--border2);line-height:1;margin-bottom:12px;}
.feature-title{font-family:var(--fu);font-size:20px;font-weight:600;letter-spacing:1px;margin-bottom:8px;color:var(--gold);}
.feature-desc{font-size:14px;color:var(--text2);line-height:1.6;}

.how-steps{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:0;margin-top:60px;border:1px solid var(--border);}
.how-step{padding:28px 24px;background:var(--card);border-right:1px solid var(--border);position:relative;}
.how-step:last-child{border-right:none;}
.how-step-num{font-family:var(--fd);font-size:48px;color:var(--gold);line-height:1;margin-bottom:12px;}
.how-step-title{font-family:var(--fu);font-size:17px;font-weight:600;letter-spacing:1px;margin-bottom:6px;}
.how-step-desc{font-size:13px;color:var(--text3);line-height:1.5;}

.cta-band{
  text-align:center;padding:100px 40px;
  background:linear-gradient(135deg,rgba(212,168,67,0.06),rgba(29,185,84,0.04));
  border-top:1px solid var(--border);
}
.cta-title{font-family:var(--fd);font-size:clamp(40px,6vw,72px);letter-spacing:4px;margin-bottom:16px;}
.cta-sub{font-size:16px;color:var(--text2);margin-bottom:36px;}

.footer{
  padding:40px;border-top:1px solid var(--border);
  display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;
}
.footer-copy{font-family:var(--fm);font-size:10px;letter-spacing:2px;color:var(--text3);}

/* ── PAGE LAYOUT ── */
.page-wrap{padding-top:64px;min-height:100vh;}
.page{max-width:1100px;margin:0 auto;padding:48px 40px;}

/* ── CARDS ── */
.card-box{background:var(--card);border:1px solid var(--border);padding:24px;transition:border-color 0.2s;}
.card-box:hover{border-color:var(--border2);}
.card-gold{border-color:rgba(212,168,67,0.25);background:linear-gradient(135deg,rgba(212,168,67,0.04),var(--card));}
.card-green{border-color:rgba(29,185,84,0.25);}

/* ── SECTION HEADER ── */
.sh{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:12px;}
.sh-title{font-family:var(--fd);font-size:32px;letter-spacing:3px;}

/* ── TABS ── */
.tabs{display:flex;gap:0;margin-bottom:28px;border-bottom:1px solid var(--border);overflow-x:auto;}
.tab{
  font-family:var(--fu);font-size:14px;font-weight:500;letter-spacing:2px;text-transform:uppercase;
  padding:12px 20px;cursor:pointer;border:none;background:none;color:var(--text3);
  border-bottom:2px solid transparent;margin-bottom:-1px;transition:all 0.2s;white-space:nowrap;
}
.tab:hover{color:var(--text2);}
.tab.active{color:var(--gold);border-bottom-color:var(--gold);}

/* ── TABLE ── */
.tbl-wrap{overflow-x:auto;}
table{width:100%;border-collapse:collapse;}
thead tr{border-bottom:1px solid var(--border2);}
th{font-family:var(--fm);font-size:10px;letter-spacing:3px;color:var(--text3);padding:10px 12px;text-align:center;text-transform:uppercase;}
th:first-child,th:nth-child(2){text-align:left;}
td{padding:12px;text-align:center;border-bottom:1px solid var(--border);font-size:14px;}
td:first-child,td:nth-child(2){text-align:left;}
tbody tr{transition:background 0.15s;}
tbody tr:hover{background:rgba(255,255,255,0.02);}
.pos{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-family:var(--fm);font-size:10px;background:var(--border);color:var(--text3);flex-shrink:0;}
.pos.t1{background:var(--gold);color:#000;font-weight:700;}
.pos.t2{background:rgba(212,168,67,0.3);color:var(--gold);}
.pos.q{background:rgba(29,185,84,0.2);color:var(--green2);}
.pts{font-family:var(--fd);font-size:18px;color:var(--gold);}
.fd{display:inline-block;width:7px;height:7px;border-radius:50%;margin:0 1px;}
.fw{background:var(--green2)}.fd-d{background:var(--gold)}.fl{background:var(--red);}
.tl{display:flex;align-items:center;gap:8px;}
.tlogo{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;overflow:hidden;}
.tlogo img{width:100%;height:100%;object-fit:cover;border-radius:50%;}
.tname{font-family:var(--fu);font-weight:600;font-size:15px;letter-spacing:0.5px;}
.gd-pos{color:var(--green2)}.gd-neg{color:var(--red)}.gd-zero{color:var(--text3);}

/* ── FIXTURES ── */
.fx-list{display:flex;flex-direction:column;gap:6px;}
.fx{
  display:grid;grid-template-columns:1fr 110px 1fr;align-items:center;gap:16px;
  background:var(--card);border:1px solid var(--border);padding:16px 20px;
  transition:all 0.2s;
}
.fx:hover{border-color:var(--border2);background:var(--card2);}
.fx.played{border-left:3px solid var(--green);}
.fx.upcoming{border-left:3px solid var(--border2);}
.fx-team{display:flex;align-items:center;gap:10px;}
.fx-team.home{justify-content:flex-end;}
.fx-name{font-family:var(--fu);font-weight:600;font-size:15px;letter-spacing:0.5px;}
.fx-score{
  font-family:var(--fd);font-size:26px;letter-spacing:4px;color:var(--gold);
  background:var(--surface);border:1px solid var(--border);
  text-align:center;padding:8px 0;
}
.fx-vs{font-family:var(--fm);font-size:10px;color:var(--text3);text-align:center;letter-spacing:2px;}
.fx-meta{font-family:var(--fm);font-size:9px;letter-spacing:2px;color:var(--text3);text-align:center;margin-top:3px;text-transform:uppercase;}
.score-in{width:46px;background:var(--surface);border:1px solid var(--border);color:var(--gold);
  font-family:var(--fd);font-size:20px;text-align:center;padding:5px;outline:none;}
.score-in:focus{border-color:var(--gold);}
.round-label{font-family:var(--fm);font-size:10px;letter-spacing:3px;color:var(--text3);margin-bottom:10px;text-transform:uppercase;}

/* ── BRACKET ── */
.bracket{display:flex;gap:0;overflow-x:auto;padding-bottom:12px;}
.br-round{display:flex;flex-direction:column;min-width:190px;}
.br-label{font-family:var(--fm);font-size:9px;letter-spacing:3px;color:var(--text3);
  text-align:center;padding:10px;border-bottom:1px solid var(--border);margin-bottom:6px;text-transform:uppercase;}
.br-matches{display:flex;flex-direction:column;justify-content:space-around;flex:1;gap:6px;padding:6px;}
.br-match{background:var(--card);border:1px solid var(--border);overflow:hidden;}
.br-team{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;
  border-bottom:1px solid var(--border);font-family:var(--fu);font-size:13px;font-weight:500;transition:background 0.15s;}
.br-team:last-child{border-bottom:none;}
.br-team.winner{color:var(--gold);background:var(--gold-glow);}
.br-score{font-family:var(--fd);font-size:16px;color:var(--gold);}
.connector{width:20px;border-top:1px solid var(--border2);margin:auto 0;flex-shrink:0;}

/* ── GROUPS GRID ── */
.groups-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;}

/* ── MODAL ── */
.backdrop{position:fixed;inset:0;background:rgba(0,0,0,0.9);backdrop-filter:blur(8px);
  z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;}
.modal{
  background:var(--surface);border:1px solid var(--border2);
  padding:32px;width:100%;max-width:460px;max-height:90vh;overflow-y:auto;
  animation:riseIn 0.3s ease;position:relative;
}
.modal-title{font-family:var(--fd);font-size:28px;letter-spacing:3px;margin-bottom:24px;color:var(--gold2);}

/* ── FORM ── */
.field{margin-bottom:16px;}
.field label{font-family:var(--fm);font-size:10px;letter-spacing:3px;color:var(--text3);
  text-transform:uppercase;display:block;margin-bottom:7px;}
.field input,.field select,.field textarea{
  width:100%;background:var(--card);border:1px solid var(--border);color:var(--text);
  padding:11px 14px;font-family:var(--fb);font-size:14px;outline:none;transition:border-color 0.2s;
  border-radius:2px;
}
.field input:focus,.field select:focus,.field textarea:focus{border-color:var(--gold);}
.field select option{background:var(--card);}
.field-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
.field-err{font-family:var(--fm);font-size:10px;color:var(--red);margin-top:6px;letter-spacing:1px;}
.divline{display:flex;align-items:center;gap:14px;margin:20px 0;
  font-family:var(--fm);font-size:10px;letter-spacing:3px;color:var(--text3);}
.divline::before,.divline::after{content:'';flex:1;height:1px;background:var(--border);}

/* ── TAGS ── */
.tag{font-family:var(--fm);font-size:9px;letter-spacing:2px;padding:3px 8px;
  border:1px solid var(--border);color:var(--text3);text-transform:uppercase;border-radius:1px;}
.tag-gold{border-color:rgba(212,168,67,0.4);color:var(--gold);}
.tag-green{border-color:rgba(29,185,84,0.4);color:var(--green2);}
.tag-red{border-color:rgba(230,57,70,0.4);color:var(--red);}

/* ── DASHBOARD ── */
.stats-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:1px;margin-bottom:40px;border:1px solid var(--border);}
.stat-box{background:var(--card);padding:20px 24px;}
.stat-label{font-family:var(--fm);font-size:10px;letter-spacing:3px;color:var(--text3);margin-bottom:6px;text-transform:uppercase;}
.stat-val{font-family:var(--fd);font-size:42px;line-height:1;color:var(--gold);}
.stat-sub{font-size:12px;color:var(--text3);margin-top:4px;}

.t-card{
  background:var(--card);border:1px solid var(--border);padding:20px 24px;
  cursor:pointer;transition:all 0.25s;display:flex;flex-direction:column;gap:12px;
  position:relative;overflow:hidden;
}
.t-card::after{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--border2);transition:background 0.3s;}
.t-card:hover{border-color:rgba(212,168,67,0.3);background:var(--card2);}
.t-card:hover::after{background:var(--gold);}
.t-name{font-family:var(--fd);font-size:22px;letter-spacing:2px;}
.t-meta{font-family:var(--fm);font-size:9px;letter-spacing:2px;color:var(--text3);text-transform:uppercase;}
.t-prog{background:var(--border);height:2px;overflow:hidden;margin-top:4px;}
.t-prog-fill{height:100%;background:linear-gradient(90deg,var(--gold),var(--green2));transition:width 0.6s;}

/* ── TEAM ROW ── */
.team-row{display:flex;align-items:center;gap:12px;padding:12px 16px;
  background:var(--card);border:1px solid var(--border);margin-bottom:6px;transition:border-color 0.2s;}
.team-row:hover{border-color:var(--border2);}
.team-row-info{flex:1;}
.team-row-name{font-family:var(--fu);font-weight:600;font-size:15px;}
.team-row-meta{font-family:var(--fm);font-size:10px;color:var(--text3);letter-spacing:1px;margin-top:2px;}

/* ── LINK BOX ── */
.link-box{display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--border);padding:10px 14px;margin-top:10px;}
.link-txt{font-family:var(--fm);font-size:11px;color:var(--green2);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}

/* ── PAID BADGE ── */
.paid-b{display:inline-flex;align-items:center;gap:6px;background:var(--gold-glow);
  border:1px solid rgba(212,168,67,0.3);padding:5px 12px;
  font-family:var(--fm);font-size:10px;letter-spacing:2px;color:var(--gold);text-transform:uppercase;}

/* ── EMPTY ── */
.empty{text-align:center;padding:64px 24px;border:1px dashed var(--border);color:var(--text3);}
.empty-icon{font-size:40px;margin-bottom:16px;opacity:0.5;}
.empty-txt{font-family:var(--fu);font-size:16px;letter-spacing:1px;margin-bottom:20px;}

/* ── TOAST ── */
.toast{position:fixed;bottom:24px;right:24px;z-index:999;
  background:var(--card2);border:1px solid var(--green);
  padding:13px 20px;font-family:var(--fu);font-size:14px;
  color:var(--green2);letter-spacing:1px;animation:riseIn 0.3s ease;max-width:300px;box-shadow:0 8px 32px rgba(0,0,0,0.4);}
.toast.err{border-color:var(--red);color:var(--red);}

/* ── SPINNER ── */
.spin{display:inline-block;width:16px;height:16px;border:2px solid var(--border2);
  border-top-color:var(--gold);border-radius:50%;animation:rotate 0.7s linear infinite;}
.spin-c{display:flex;align-items:center;justify-content:center;padding:80px;}
@keyframes rotate{to{transform:rotate(360deg);}}

/* ── LOGO UPLOAD ── */
.logo-up{border:1px dashed var(--border2);padding:16px;text-align:center;cursor:pointer;transition:border-color 0.2s;}
.logo-up:hover{border-color:var(--gold);}
.logo-prev{width:48px;height:48px;border-radius:50%;object-fit:cover;}

/* ── ANIMATIONS ── */
@keyframes riseIn{from{opacity:0;transform:translateY(20px);}to{opacity:1;transform:translateY(0);}}
@keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
.rise{animation:riseIn 0.5s ease both;}
.rise-1{animation-delay:0.1s;} .rise-2{animation-delay:0.2s;} .rise-3{animation-delay:0.3s;} .rise-4{animation-delay:0.4s;}

/* ── RESPONSIVE ── */
@media(max-width:768px){
  .nav{padding:0 20px;}
  .nav-links{display:none;}
  .hero-features{grid-template-columns:1fr;}
  .page{padding:40px 20px;}
  .section{padding:60px 20px;}
  .fx{grid-template-columns:1fr 80px 1fr;gap:8px;}
  .fx-name{font-size:12px;}
  .field-row{grid-template-columns:1fr;}
  .how-steps{grid-template-columns:1fr 1fr;}
  .stats-row{grid-template-columns:1fr 1fr;}
}
@media(max-width:480px){
  .hero-title{font-size:clamp(52px,16vw,120px);}
  .hero-features{grid-template-columns:1fr;}
  .how-steps{grid-template-columns:1fr;}
}
`;

// ── TOAST COMPONENT ───────────────────────────────────────────
function Toast({msg,type="ok",onClose}){
  useEffect(()=>{const t=setTimeout(onClose,3500);return()=>clearTimeout(t);},[]);
  return <div className={`toast ${type==="err"?"err":""}`}>{type==="ok"?"✓ ":""}{msg}</div>;
}

// ── USE SCROLL ─────────────────────────────────────────────────
function useScroll(){
  const [scrolled,setScrolled]=useState(false);
  useEffect(()=>{
    const h=()=>setScrolled(window.scrollY>40);
    window.addEventListener("scroll",h);return()=>window.removeEventListener("scroll",h);
  },[]);
  return scrolled;
}

// ── LEAGUE TABLE ──────────────────────────────────────────────
function LeagueTable({teams,fixtures,title}){
  const rows=calcTable(teams,fixtures);
  return(
    <div>
      <div style={{fontFamily:"var(--fd)",fontSize:17,letterSpacing:2,marginBottom:14,color:"var(--gold2)"}}>{title}</div>
      <div className="tbl-wrap">
        <table>
          <thead><tr>
            <th style={{width:28}}>#</th>
            <th style={{textAlign:"left"}}>Team</th>
            <th>P</th><th>W</th><th>D</th><th>L</th>
            <th>GF</th><th>GA</th><th>GD</th><th>Form</th><th>Pts</th>
          </tr></thead>
          <tbody>{rows.map((t,i)=>{
            const pts=t.won*3+t.drew,gd=t.gf-t.ga;
            return(
              <tr key={t.id}>
                <td><span className={`pos ${i===0?"t1":i===1?"t2":i<3?"q":""}`}>{i+1}</span></td>
                <td><div className="tl">
                  <div className="tlogo" style={{background:(t.color||"#333")+"33"}}>
                    {t.logo_url?<img src={t.logo_url} alt={t.name}/>:"⚽"}
                  </div>
                  <span className="tname">{t.name}</span>
                </div></td>
                <td>{t.played}</td><td>{t.won}</td><td>{t.drew}</td><td>{t.lost}</td>
                <td>{t.gf}</td><td>{t.ga}</td>
                <td className={gd>0?"gd-pos":gd<0?"gd-neg":"gd-zero"}>{gd>0?"+":""}{gd}</td>
                <td>{(t.form||[]).slice(-5).map((f,fi)=><span key={fi} className={`fd ${f==="W"?"fw":f==="D"?"fd-d":"fl"}`}/>)}</td>
                <td><span className="pts">{pts}</span></td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
      <div style={{display:"flex",gap:16,marginTop:10,fontFamily:"var(--fm)",fontSize:9,letterSpacing:2,color:"var(--text3)"}}>
        <span><span style={{display:"inline-block",width:8,height:8,borderRadius:"50%",background:"var(--gold)",marginRight:5}}/>1st</span>
        <span><span style={{display:"inline-block",width:8,height:8,borderRadius:"50%",background:"rgba(212,168,67,0.3)",marginRight:5}}/>2nd</span>
        <span><span style={{display:"inline-block",width:8,height:8,borderRadius:"50%",background:"rgba(29,185,84,0.2)",marginRight:5}}/>Qualifies</span>
      </div>
    </div>
  );
}

// ── FIXTURE LIST ──────────────────────────────────────────────
function FixtureList({fixtures,teams,onSave,isHost}){
  const [scores,setScores]=useState({});
  const tm=Object.fromEntries((teams||[]).map(t=>[t.id,t]));
  const byRound=fixtures.reduce((acc,f)=>{const r=f.round||"Round 1";if(!acc[r])acc[r]=[];acc[r].push(f);return acc;},{});

  return(
    <div>
      {Object.entries(byRound).map(([round,rfi])=>(
        <div key={round} style={{marginBottom:28}}>
          <div className="round-label">{round}</div>
          <div className="fx-list">
            {rfi.map(f=>{
              const home=tm[f.home_team_id],away=tm[f.away_team_id];
              if(!home||!away)return null;
              return(
                <div key={f.id} className={`fx ${f.played?"played":"upcoming"}`}>
                  <div className="fx-team home">
                    <span className="fx-name">{home.name}</span>
                    <div className="tlogo" style={{background:(home.color||"#333")+"33"}}>{home.logo_url?<img src={home.logo_url} alt=""/>:"⚽"}</div>
                  </div>
                  <div>
                    {f.played
                      ?<div className="fx-score">{f.home_goals} – {f.away_goals}</div>
                      :isHost
                        ?<div style={{display:"flex",alignItems:"center",gap:4,justifyContent:"center"}}>
                          <input className="score-in" type="number" min="0" placeholder="0" defaultValue={f.home_goals??""} onChange={e=>setScores(s=>({...s,[f.id]:{...s[f.id],home:parseInt(e.target.value)||0}}))}/>
                          <span style={{fontFamily:"var(--fm)",color:"var(--text3)"}}>:</span>
                          <input className="score-in" type="number" min="0" placeholder="0" defaultValue={f.away_goals??""} onChange={e=>setScores(s=>({...s,[f.id]:{...s[f.id],away:parseInt(e.target.value)||0}}))}/>
                        </div>
                        :<div className="fx-vs">VS</div>
                    }
                    <div className="fx-meta">{f.stage} · {f.match_date||""}</div>
                  </div>
                  <div className="fx-team">
                    <div className="tlogo" style={{background:(away.color||"#333")+"33"}}>{away.logo_url?<img src={away.logo_url} alt=""/>:"⚽"}</div>
                    <span className="fx-name">{away.name}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {isHost&&Object.keys(scores).length>0&&(
        <div style={{display:"flex",justifyContent:"flex-end",marginTop:16}}>
          <button className="btn btn-green" onClick={()=>onSave&&onSave(scores)}>Save Results ✓</button>
        </div>
      )}
    </div>
  );
}

// ── BRACKET ───────────────────────────────────────────────────
function Bracket({fixtures,teams}){
  const tm=Object.fromEntries((teams||[]).map(t=>[t.id,t]));
  const stages=["round_of_16","quarter","semi","final"];
  const labels={round_of_16:"Round of 16",quarter:"Quarter Finals",semi:"Semi Finals",final:"⚽ Final"};
  const rounds=stages.map(s=>({label:labels[s],matches:(fixtures||[]).filter(f=>f.stage===s)})).filter(r=>r.matches.length>0);
  if(!rounds.length)return<div className="empty"><div className="empty-icon">🏆</div><div className="empty-txt">Knockout stage not started yet</div></div>;
  return(
    <div className="bracket">
      {rounds.map((round,ri)=>(
        <div key={ri} style={{display:"flex",alignItems:"stretch"}}>
          <div className="br-round">
            <div className="br-label">{round.label}</div>
            <div className="br-matches">
              {round.matches.map((m,mi)=>{
                const home=tm[m.home_team_id],away=tm[m.away_team_id];
                const hw=m.played&&m.home_goals>m.away_goals,aw=m.played&&m.away_goals>m.home_goals;
                return(
                  <div key={mi} className="br-match">
                    <div className={`br-team ${hw?"winner":""}`}><span>{home?.name||"TBD"}</span><span className="br-score">{m.played?m.home_goals:"–"}</span></div>
                    <div className={`br-team ${aw?"winner":""}`}><span>{away?.name||"TBD"}</span><span className="br-score">{m.played?m.away_goals:"–"}</span></div>
                  </div>
                );
              })}
            </div>
          </div>
          {ri<rounds.length-1&&(
            <div style={{display:"flex",flexDirection:"column",justifyContent:"space-around",padding:"0 2px"}}>
              {round.matches.filter((_,i)=>i%2===0).map((_,ci)=><div key={ci} className="connector"/>)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── AUTH MODAL ────────────────────────────────────────────────
function AuthModal({mode,onClose,onAuth,showToast}){
  const [email,setEmail]=useState("");const [pass,setPass]=useState("");
  const [name,setName]=useState("");const [loading,setLoading]=useState(false);const [err,setErr]=useState("");
  const handle=async()=>{
    if(!email||!pass){setErr("Please fill all fields");return;}
    setLoading(true);setErr("");
    try{
      if(mode==="signup"){
        const r=await sb.signUp(email,pass,name);
        if(r.error){setErr(r.error.message);setLoading(false);return;}
        showToast("Account created! Check your email or disable confirmation in Supabase.");
        onClose();
      }else{
        const r=await sb.signIn(email,pass);
        if(r.error){setErr(r.error.message);setLoading(false);return;}
        onAuth({token:r.access_token,email,name:r.user?.user_metadata?.full_name||email.split("@")[0],id:r.user?.id});
        onClose();
      }
    }catch(e){setErr("Connection error. Try again.");}
    setLoading(false);
  };
  return(
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-title">{mode==="login"?"Welcome Back":"Create Account"}</div>
        {mode==="signup"&&<div className="field"><label>Full Name</label><input placeholder="Your name" value={name} onChange={e=>setName(e.target.value)}/></div>}
        <div className="field"><label>Email</label><input type="email" placeholder="email@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div>
        <div className="field"><label>Password</label><input type="password" placeholder="Min 6 characters" value={pass} onChange={e=>setPass(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handle()}/></div>
        {err&&<div className="field-err">{err}</div>}
        <div style={{display:"flex",gap:8,marginTop:14}}>
          <button className="btn btn-primary" style={{flex:1}} onClick={handle} disabled={loading}>
            {loading?<span className="spin"/>:mode==="login"?"Sign In →":"Create Account →"}
          </button>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        </div>
        <div style={{marginTop:14,fontFamily:"var(--fm)",fontSize:10,color:"var(--text3)",letterSpacing:1,textAlign:"center"}}>
          {mode==="login"?"Don't have an account? ":"Already have an account? "}
          <span style={{color:"var(--gold)",cursor:"pointer"}} onClick={()=>{}}>{mode==="login"?"Sign up":"Sign in"}</span>
        </div>
      </div>
    </div>
  );
}

// ── CREATE TOURNAMENT MODAL ───────────────────────────────────
function CreateModal({onClose,onCreate}){
  const [form,setForm]=useState({name:"",format:"Group + Knockout",num_teams:"8",num_groups:"2",is_paid:false,entry_fee:"",payment_info:""});
  const [loading,setLoading]=useState(false);
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const handle=async()=>{
    if(!form.name.trim())return;
    setLoading(true);
    await onCreate({name:form.name.trim(),format:form.format,num_teams:parseInt(form.num_teams),
      num_groups:parseInt(form.num_groups),teams_per_group:parseInt(form.num_teams)/parseInt(form.num_groups),
      is_paid:form.is_paid,entry_fee:form.entry_fee||null,payment_info:form.payment_info||null,
      status:"Upcoming",slug:slugify(form.name)});
    setLoading(false);
  };
  return(
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-title">New Tournament</div>
        <div className="field"><label>Tournament Name</label><input placeholder="e.g. Lagos Premier Cup 2025" value={form.name} onChange={e=>set("name",e.target.value)}/></div>
        <div className="field-row">
          <div className="field"><label>Format</label>
            <select value={form.format} onChange={e=>set("format",e.target.value)}>
              <option>Group + Knockout</option><option>League Only</option><option>Knockout Only</option>
            </select>
          </div>
          <div className="field"><label>Teams</label>
            <select value={form.num_teams} onChange={e=>set("num_teams",e.target.value)}>
              <option>4</option><option>8</option><option>12</option><option>16</option><option>32</option>
            </select>
          </div>
        </div>
        {form.format.includes("Group")&&(
          <div className="field"><label>Number of Groups</label>
            <select value={form.num_groups} onChange={e=>set("num_groups",e.target.value)}>
              <option>2</option><option>4</option><option>8</option>
            </select>
          </div>
        )}
        <div className="divline">Paid Entry — Optional</div>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
          <input type="checkbox" id="paid" checked={form.is_paid} onChange={e=>set("is_paid",e.target.checked)} style={{width:15,height:15,accentColor:"var(--gold)"}}/>
          <label htmlFor="paid" style={{fontFamily:"var(--fu)",fontSize:15,cursor:"pointer"}}>This is a paid tournament</label>
        </div>
        {form.is_paid&&<>
          <div className="field"><label>Entry Fee</label><input placeholder="e.g. ₦5,000 or $20" value={form.entry_fee} onChange={e=>set("entry_fee",e.target.value)}/></div>
          <div className="field"><label>Payment Info / Link</label><input placeholder="Bank details or payment link" value={form.payment_info} onChange={e=>set("payment_info",e.target.value)}/></div>
        </>}
        <div style={{display:"flex",gap:8,marginTop:14}}>
          <button className="btn btn-primary" style={{flex:1}} onClick={handle} disabled={loading}>
            {loading?<span className="spin"/>:"Create Tournament →"}
          </button>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── ADD TEAM MODAL ────────────────────────────────────────────
function AddTeamModal({onClose,onAdd,groups}){
  const [form,setForm]=useState({name:"",group_name:groups[0]||"A",color:"#d4a843",contact_name:"",contact_phone:""});
  const [logoFile,setLogoFile]=useState(null);const [preview,setPreview]=useState(null);const [loading,setLoading]=useState(false);
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const handleFile=e=>{const f=e.target.files[0];if(f){setLogoFile(f);setPreview(URL.createObjectURL(f));}};
  const handle=async()=>{if(!form.name.trim())return;setLoading(true);await onAdd(form,logoFile);setLoading(false);};
  return(
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-title">Add Team</div>
        <div className="field"><label>Team Name</label><input placeholder="e.g. Arsenal FC" value={form.name} onChange={e=>set("name",e.target.value)}/></div>
        <div className="field-row">
          <div className="field"><label>Group</label>
            <select value={form.group_name} onChange={e=>set("group_name",e.target.value)}>
              {groups.map(g=><option key={g}>{g}</option>)}
            </select>
          </div>
          <div className="field"><label>Team Color</label>
            <input type="color" value={form.color} onChange={e=>set("color",e.target.value)} style={{height:42,padding:"2px 4px",cursor:"pointer"}}/>
          </div>
        </div>
        <div className="field-row">
          <div className="field"><label>Contact Name</label><input placeholder="Manager name" value={form.contact_name} onChange={e=>set("contact_name",e.target.value)}/></div>
          <div className="field"><label>Contact Phone</label><input placeholder="Phone" value={form.contact_phone} onChange={e=>set("contact_phone",e.target.value)}/></div>
        </div>
        <div className="field">
          <label>Team Logo (optional)</label>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            {preview&&<img src={preview} className="logo-prev" alt="preview"/>}
            <label className="logo-up" style={{flex:1,cursor:"pointer"}}>
              <input type="file" accept="image/*" style={{display:"none"}} onChange={handleFile}/>
              <div style={{fontFamily:"var(--fm)",fontSize:10,letterSpacing:2,color:"var(--text3)"}}>{logoFile?logoFile.name:"CLICK TO UPLOAD"}</div>
            </label>
          </div>
        </div>
        <div style={{display:"flex",gap:8,marginTop:14}}>
          <button className="btn btn-primary" style={{flex:1}} onClick={handle} disabled={loading}>
            {loading?<span className="spin"/>:"Add Team →"}
          </button>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── TOURNAMENT PAGE ───────────────────────────────────────────
function TournamentPage({tournamentId,isHost,token,user,onBack,showToast}){
  const [tournament,setTournament]=useState(null);
  const [teams,setTeams]=useState([]);
  const [fixtures,setFixtures]=useState([]);
  const [tab,setTab]=useState("table");
  const [loading,setLoading]=useState(true);
  const [showAdd,setShowAdd]=useState(false);

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const[t,te,fi]=await Promise.all([
        sb.get(null,"tournaments",`id=eq.${tournamentId}&select=*`),
        sb.get(null,"teams",`tournament_id=eq.${tournamentId}&select=*&order=group_name,name`),
        sb.get(null,"fixtures",`tournament_id=eq.${tournamentId}&select=*&order=round,created_at`),
      ]);
      setTournament(Array.isArray(t)?t[0]:t);
      setTeams(Array.isArray(te)?te:[]);
      setFixtures(Array.isArray(fi)?fi:[]);
    }catch(e){console.error(e);}
    setLoading(false);
  },[tournamentId]);

  useEffect(()=>{load();},[load]);

  const saveScores=async(scores)=>{
    try{
      await Promise.all(Object.entries(scores).map(([id,s])=>
        sb.patch(token,"fixtures",id,{home_goals:s.home,away_goals:s.away,played:true,updated_at:new Date().toISOString()})
      ));
      showToast("Scores saved!");load();
    }catch(e){showToast("Failed to save scores","err");}
  };

  const addTeam=async(form,logoFile)=>{
    try{
      let logo_url=null;
      if(logoFile&&token){
        const path=`${tournamentId}/${Date.now()}-${logoFile.name}`;
        logo_url=await sb.uploadLogo(token,logoFile,path);
      }
      await sb.post(token,"teams",{...form,tournament_id:tournamentId,logo_url});
      setShowAdd(false);showToast("Team added!");load();
    }catch(e){showToast("Failed to add team","err");}
  };

  const genFixtures=async()=>{
    try{
      const groups=[...new Set(teams.map(t=>t.group_name))];
      let all=[];
      groups.forEach(g=>{
        const gt=teams.filter(t=>t.group_name===g);
        all=[...all,...roundRobin(gt,tournamentId,"group")];
      });
      await Promise.all(all.map(f=>sb.post(token,"fixtures",f)));
      showToast("Fixtures generated!");load();
    }catch(e){showToast("Failed to generate fixtures","err");}
  };

  if(loading)return<div className="spin-c"><div className="spin"/></div>;
  if(!tournament)return<div className="page"><div className="empty"><div className="empty-icon">❌</div><div className="empty-txt">Tournament not found</div></div></div>;

  const groups=[...new Set(teams.map(t=>t.group_name))].sort();
  const groupFx=fixtures.filter(f=>f.stage==="group");
  const knockoutFx=fixtures.filter(f=>f.stage!=="group");
  const shareUrl=`${window.location.origin}${window.location.pathname}#t/${tournament.id}`;
  const numGroups=tournament.num_groups||groups.length||2;

  return(
    <div className="page rise">
      {/* Header */}
      <div style={{marginBottom:32}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:6,flexWrap:"wrap"}}>
          {onBack&&<button className="btn btn-ghost btn-sm" onClick={onBack}>← Back</button>}
          <div style={{fontFamily:"var(--fd)",fontSize:36,letterSpacing:3}}>{tournament.name}</div>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",marginBottom:12}}>
          <span className={`tag ${tournament.status==="Live"?"tag-green":tournament.status==="Completed"?"tag-red":"tag-gold"}`}>● {tournament.status}</span>
          <span className="tag">{tournament.format}</span>
          <span className="tag">{teams.length}/{tournament.num_teams} Teams</span>
          {tournament.is_paid&&<span className="paid-b">💰 {tournament.entry_fee}</span>}
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:12}}>
          {isHost&&<button className="btn btn-primary btn-sm" onClick={()=>setShowAdd(true)}>+ Add Team</button>}
          {isHost&&fixtures.length===0&&teams.length>=2&&<button className="btn btn-green btn-sm" onClick={genFixtures}>⚡ Generate Fixtures</button>}
        </div>
        <div className="link-box">
          <span className="link-txt">{shareUrl}</span>
          <button className="btn btn-ghost btn-xs" onClick={()=>{navigator.clipboard.writeText(shareUrl);showToast("Link copied!");}}>Copy</button>
        </div>
        {tournament.is_paid&&tournament.payment_info&&(
          <div style={{marginTop:10,padding:"10px 14px",background:"var(--gold-glow)",border:"1px solid rgba(212,168,67,0.25)",fontFamily:"var(--fm)",fontSize:11,color:"var(--gold)",letterSpacing:1}}>
            💳 {tournament.payment_info}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs">
        {["table","fixtures","knockout"].map(t=>(
          <button key={t} className={`tab ${tab===t?"active":""}`} onClick={()=>setTab(t)}>
            {t==="table"?"League Table":t==="fixtures"?"Fixtures":"Knockout"}
          </button>
        ))}
        {isHost&&<button className={`tab ${tab==="teams"?"active":""}`} onClick={()=>setTab("teams")}>Teams</button>}
        {isHost&&<button className={`tab ${tab==="settings"?"active":""}`} onClick={()=>setTab("settings")}>Settings</button>}
      </div>

      {/* Content */}
      {tab==="table"&&(
        <div className="groups-grid rise">
          {groups.map(g=>(
            <div key={g} className="card-box">
              <LeagueTable teams={teams.filter(t=>t.group_name===g)} fixtures={groupFx} title={`Group ${g}`}/>
            </div>
          ))}
          {groups.length===0&&<div className="empty"><div className="empty-icon">📊</div><div className="empty-txt">No teams added yet</div>{isHost&&<button className="btn btn-primary" style={{marginTop:16}} onClick={()=>setShowAdd(true)}>Add First Team</button>}</div>}
        </div>
      )}

      {tab==="fixtures"&&(
        <div className="rise">
          {fixtures.length===0
            ?<div className="empty"><div className="empty-icon">📅</div><div className="empty-txt">No fixtures yet</div>
                {isHost&&teams.length>=2&&<button className="btn btn-primary" style={{marginTop:16}} onClick={genFixtures}>Generate Fixtures</button>}
              </div>
            :<FixtureList fixtures={fixtures} teams={teams} onSave={saveScores} isHost={isHost}/>
          }
        </div>
      )}

      {tab==="knockout"&&(
        <div className="card-box rise"><Bracket fixtures={knockoutFx} teams={teams}/></div>
      )}

      {tab==="teams"&&isHost&&(
        <div className="rise">
          {teams.length===0
            ?<div className="empty"><div className="empty-icon">👥</div><div className="empty-txt">No teams added yet</div><button className="btn btn-primary" style={{marginTop:16}} onClick={()=>setShowAdd(true)}>Add First Team</button></div>
            :groups.map(g=>(
              <div key={g} style={{marginBottom:28}}>
                <div className="round-label">Group {g}</div>
                {teams.filter(t=>t.group_name===g).map(t=>(
                  <div key={t.id} className="team-row">
                    <div className="tlogo" style={{width:36,height:36,background:(t.color||"#333")+"33",fontSize:18}}>
                      {t.logo_url?<img src={t.logo_url} alt={t.name} style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"50%"}}/>:"⚽"}
                    </div>
                    <div className="team-row-info">
                      <div className="team-row-name">{t.name}</div>
                      <div className="team-row-meta">{t.contact_name}{t.contact_phone?` · ${t.contact_phone}`:""}</div>
                    </div>
                    {tournament.is_paid&&<span className={`tag ${t.paid?"tag-green":"tag-red"}`}>{t.paid?"PAID":"UNPAID"}</span>}
                    <button className="btn btn-red btn-xs" onClick={async()=>{await sb.del(token,"teams",t.id);load();}}>✕</button>
                  </div>
                ))}
              </div>
            ))
          }
        </div>
      )}

      {tab==="settings"&&isHost&&(
        <SettingsPanel tournament={tournament} token={token} onSave={()=>{load();showToast("Settings saved!");}}/>
      )}

      {showAdd&&<AddTeamModal onClose={()=>setShowAdd(false)} onAdd={addTeam} groups={genGroups(numGroups)}/>}
    </div>
  );
}

function SettingsPanel({tournament,token,onSave}){
  const [form,setForm]=useState({name:tournament.name,status:tournament.status,entry_fee:tournament.entry_fee||"",payment_info:tournament.payment_info||""});
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const save=async()=>{await sb.patch(token,"tournaments",tournament.id,{...form,updated_at:new Date().toISOString()});onSave();};
  return(
    <div className="card-box rise" style={{maxWidth:460}}>
      <div style={{fontFamily:"var(--fd)",fontSize:22,marginBottom:20,color:"var(--gold2)"}}>Tournament Settings</div>
      <div className="field"><label>Name</label><input value={form.name} onChange={e=>set("name",e.target.value)}/></div>
      <div className="field"><label>Status</label>
        <select value={form.status} onChange={e=>set("status",e.target.value)}>
          <option>Upcoming</option><option>Live</option><option>Completed</option>
        </select>
      </div>
      {tournament.is_paid&&<>
        <div className="field"><label>Entry Fee</label><input value={form.entry_fee} onChange={e=>set("entry_fee",e.target.value)}/></div>
        <div className="field"><label>Payment Info</label><input value={form.payment_info} onChange={e=>set("payment_info",e.target.value)}/></div>
      </>}
      <button className="btn btn-primary" onClick={save}>Save Changes ✓</button>
    </div>
  );
}

// ── DASHBOARD PAGE ────────────────────────────────────────────
function Dashboard({user,token,showToast,onViewTournament}){
  const [tournaments,setTournaments]=useState([]);
  const [loading,setLoading]=useState(true);
  const [showCreate,setShowCreate]=useState(false);

  const load=async()=>{
    setLoading(true);
    try{
      const data=await sb.get(token,"tournaments",`host_id=eq.${user.id}&select=*&order=created_at.desc`);
      setTournaments(Array.isArray(data)?data:[]);
    }catch(e){console.error(e);}
    setLoading(false);
  };
  useEffect(()=>{load();},[]);

  const handleCreate=async(body)=>{
    try{
      console.log("USER:", user);
      console.log("TOKEN:", token);
      console.log("BODY:", {...body, host_id:user?.id || null});
      const data=await sb.post(token,"tournaments",{...body,host_id:user?.id || null});
      const newT=Array.isArray(data)?data[0]:data;
      setShowCreate(false);showToast("Tournament created!");
      load();
if(newT?.id) onViewTournament(newT.id);
    }catch(e){showToast("Failed to create","err");}
  };

  return(
    <div className="page rise">
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:12,marginBottom:36}}>
        <div>
          <div style={{fontFamily:"var(--fm)",fontSize:10,letterSpacing:4,color:"var(--text3)",marginBottom:8,textTransform:"uppercase"}}>Host Dashboard</div>
          <div style={{fontFamily:"var(--fd)",fontSize:42,letterSpacing:4}}>Welcome, {user.name}</div>
        </div>
        <button className="btn btn-primary" onClick={()=>setShowCreate(true)}>+ New Tournament</button>
      </div>

      <div className="stats-row">
        <div className="stat-box card-gold">
          <div className="stat-label">Tournaments</div>
          <div className="stat-val">{tournaments.length}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Live Now</div>
          <div className="stat-val" style={{color:"var(--green2)"}}>{tournaments.filter(t=>t.status==="Live").length}</div>
          <div className="stat-sub" style={{color:"var(--green)"}}>● Active</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Total Teams</div>
          <div className="stat-val">{tournaments.reduce((a,t)=>a+(t.num_teams||0),0)}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Paid Events</div>
          <div className="stat-val">{tournaments.filter(t=>t.is_paid).length}</div>
        </div>
      </div>

      <div className="sh"><div className="sh-title">My Tournaments</div></div>

      {loading
        ?<div className="spin-c"><div className="spin"/></div>
        :tournaments.length===0
          ?<div className="empty"><div className="empty-icon">🏆</div><div className="empty-txt">No tournaments yet</div><button className="btn btn-primary" onClick={()=>setShowCreate(true)}>Create your first</button></div>
          :<div style={{display:"flex",flexDirection:"column",gap:10}}>
            {tournaments.map(t=>(
              <div key={t.id} className="t-card" onClick={()=>onViewTournament(t.id)}>
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                  <div>
                    <div className="t-name">{t.name}</div>
                    <div className="t-meta" style={{marginTop:4}}>{t.num_teams} Teams · {t.format}</div>
                  </div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <span className={`tag ${t.status==="Live"?"tag-green":t.status==="Completed"?"":""}`}>{t.status}</span>
                    {t.is_paid&&<span className="tag tag-gold">💰 {t.entry_fee}</span>}
                  </div>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button className="btn btn-primary btn-sm" onClick={e=>{e.stopPropagation();onViewTournament(t.id);}}>Manage →</button>
                  <button className="btn btn-ghost btn-sm" onClick={e=>{e.stopPropagation();navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#t/${t.id}`);}}>🔗 Share</button>
                </div>
              </div>
            ))}
          </div>
      }

      {showCreate&&<CreateModal onClose={()=>setShowCreate(false)} onCreate={handleCreate}/>}
    </div>
  );
}

// ── HOME PAGE ─────────────────────────────────────────────────
function Home({onNav,user,setAuthMode}){
  return(
    <div>
      {/* Hero */}
      <div className="hero-wrap">
        <div className="hero-bg"/>
        <div className="hero-grid"/>
        <div className="hero-lines">
          <div className="hero-line"/><div className="hero-line"/><div className="hero-line"/>
        </div>
        <div className="hero-content">
          <div className="hero-kicker"><span className="hero-kicker-dot"/>Live Tournament Platform</div>
          <h1 className="hero-title">
            <span className="hero-title-line1">TOURNEY</span>
            <span className="hero-title-line2">PRO</span>
          </h1>
          <div className="hero-divider"/>
          <p className="hero-sub">The complete platform to host, manage and broadcast professional football tournaments. Group stages, knockouts, live tables — share with the world in seconds.</p>
          <div className="hero-actions">
            {user
              ?<button className="btn btn-primary" onClick={()=>onNav("dashboard")}>Go to Dashboard →</button>
              :<>
                <button className="btn btn-primary" onClick={()=>setAuthMode("signup")}>Host a Tournament →</button>
                <button className="btn btn-secondary" onClick={()=>onNav("browse")}>View Live Tournaments</button>
              </>
            }
          </div>
          <div className="hero-features">
            {[["📊","Group Stage","Full tables with GD, form & live standings"],["🏆","Knockout Bracket","Auto-generated brackets from group results"],["🔗","Share Instantly","Public link — anyone views, no login needed"]].map(([icon,title,desc])=>(
              <div key={title} className="hero-feature">
                <div className="hero-feature-icon">{icon}</div>
                <div className="hero-feature-title">{title}</div>
                <div className="hero-feature-desc">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="section-full">
        <div className="section-inner">
          <div style={{maxWidth:480}}>
            <div className="section-eyebrow">Everything You Need</div>
            <div className="section-heading">Built for serious tournament hosts</div>
            <div className="section-sub">From grassroots street football to organized league competitions — TourneyPro handles it all.</div>
          </div>
          <div className="features-grid">
            {[
              ["01","Group Stage Management","Organize teams into groups, auto-generate round-robin fixtures and track standings in real time."],
              ["02","Knockout Brackets","Automatic bracket generation from group results. Quarter finals to the grand final — all visualized."],
              ["03","Live League Table","Points, goal difference, form guide — everything updates the moment you enter a result."],
              ["04","Team Logos & Profiles","Upload team logos, set team colors and add contact info for each registered team."],
              ["05","Paid Tournaments","Set an entry fee, add payment details and track which teams have paid their registration."],
              ["06","Shareable Public Links","Every tournament gets a unique URL. Share it — viewers see everything without logging in."],
            ].map(([num,title,desc])=>(
              <div key={num} className="feature-card">
                <div className="feature-num">{num}</div>
                <div className="feature-title">{title}</div>
                <div className="feature-desc">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How it works */}
      <div className="section">
        <div style={{maxWidth:480,marginBottom:0}}>
          <div className="section-eyebrow">Simple Process</div>
          <div className="section-heading">Up and running in minutes</div>
        </div>
        <div className="how-steps">
          {[["01","Create Account","Sign up free — no credit card, no subscriptions."],["02","Set Up Tournament","Name it, pick your format, set groups and team count."],["03","Add Teams","Add team names, colors and optional logos."],["04","Go Live","Generate fixtures, enter results and share your link."]].map(([n,t,d])=>(
            <div key={n} className="how-step">
              <div className="how-step-num">{n}</div>
              <div className="how-step-title">{t}</div>
              <div className="how-step-desc">{d}</div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="cta-band">
        <div className="cta-title">Ready to host?</div>
        <div className="cta-sub">Create your first tournament for free in under 2 minutes.</div>
        {user
          ?<button className="btn btn-primary" onClick={()=>onNav("dashboard")}>Go to Dashboard →</button>
          :<button className="btn btn-primary" onClick={()=>setAuthMode("signup")}>Get Started Free →</button>
        }
      </div>

      {/* Footer */}
      <footer className="footer">
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:24,height:24,background:"linear-gradient(135deg,var(--gold),var(--green))",clipPath:"polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10}}>⚽</div>
          <div style={{fontFamily:"var(--fd)",fontSize:16,letterSpacing:3,background:"linear-gradient(90deg,var(--gold2),var(--green2))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>TOURNEYPRO</div>
        </div>
        <div className="footer-copy">© 2025 TOURNEYPRO · FREE TO USE · BUILT FOR FOOTBALL</div>
      </footer>
    </div>
  );
}

// ── APP ───────────────────────────────────────────────────────
export default function App(){
  const [page,setPage]=useState("home");
  const [user,setUser]=useState(()=>{
  try{const u=localStorage.getItem("tp_user");return u?JSON.parse(u):null;}
  catch{return null;}
});
  const [authMode,setAuthMode]=useState(null);
  const [toast,setToast]=useState(null);
  const [viewId,setViewId]=useState(null);
  const scrolled=useScroll();

  useEffect(()=>{
    const check=()=>{
      const hash=window.location.hash;
      if(hash.startsWith("#t/")){
        const id=hash.replace("#t/","");
        if(id&&id!=="undefined"){setViewId(id);setPage("tournament");}
      }
    };
    check();
    window.addEventListener("hashchange",check);
    return()=>window.removeEventListener("hashchange",check);
  },[]);

  const showToast=(msg,type="ok")=>setToast({msg,type});

  const handleAuth=(userData)=>{
  const u = {...userData, token: userData.token || userData.access_token};
  setUser(u);
  localStorage.setItem("tp_user", JSON.stringify(u));
  setPage("dashboard");
  showToast("Signed in!");
};

  const viewTournament=(id)=>{
    if(!id||id==="undefined")return;
    setViewId(id);setPage("tournament");
    window.location.hash=`t/${id}`;
  };

  const goHome=()=>{setPage("home");window.location.hash="";window.scrollTo(0,0);};

  const navItems=[
    {id:"home",label:"Home"},
    ...(user?[{id:"dashboard",label:"Dashboard"}]:[]),
  ];

  return(
    <>
      <style>{css}</style>
      <div style={{minHeight:"100vh"}}>
        {/* NAV */}
        <nav className={`nav ${scrolled?"scrolled":""}`}>
          <div className="nav-brand" onClick={goHome}>
            <div className="nav-emblem">⚽</div>
            <div className="nav-wordmark">TOURNEYPRO</div>
          </div>
          <div className="nav-links">
            {navItems.map(n=>(
              <button key={n.id} className={`nav-btn ${page===n.id?"active":""}`} onClick={()=>setPage(n.id)}>{n.label}</button>
            ))}
          </div>
          <div className="nav-actions">
            {user
              ?<>
                <span className="nav-user">{user.name}</span>
                <button className="btn btn-ghost btn-sm" onClick={async()=>{await sb.signOut(user.token);setUser(null);goHome();}}>Sign Out</button>
              </>
              :<>
                <button className="btn btn-secondary btn-sm" onClick={()=>setAuthMode("login")}>Sign In</button>
                <button className="btn btn-primary btn-sm" onClick={()=>setAuthMode("signup")}>Get Started</button>
              </>
            }
          </div>
        </nav>

        {/* PAGES */}
        {page==="home"&&<Home onNav={setPage} user={user} setAuthMode={setAuthMode}/>}

        {page==="dashboard"&&user&&(
          <div className="page-wrap">
            <Dashboard user={user} token={user.token} showToast={showToast} onViewTournament={viewTournament}/>
          </div>
        )}

        {page==="tournament"&&viewId&&(
          <div className="page-wrap">
            <TournamentPage
              tournamentId={viewId}
              isHost={!!user}
              token={user?.token}
              user={user}
              onBack={user?()=>setPage("dashboard"):null}
              showToast={showToast}
            />
          </div>
        )}

        {authMode&&<AuthModal mode={authMode} onClose={()=>setAuthMode(null)} onAuth={handleAuth} showToast={showToast}/>}
        {toast&&<Toast msg={toast.msg} type={toast.type} onClose={()=>setToast(null)}/>}
      </div>
    </>
  );
}
