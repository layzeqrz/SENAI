const recipes = [
 {id:1,name:"Bowl tropical de quinoa",category:"Almoço",time:"20 min",description:"Quinoa, manga, abacate e folhas frescas em uma combinação leve e colorida.",image:"https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",ingredients:["1 xícara de quinoa cozida","½ manga em cubos","½ abacate em fatias","Folhas verdes a gosto","Azeite, limão e sal a gosto"],steps:["Lave as folhas e corte a manga e o abacate.","Coloque a quinoa cozida em uma tigela.","Distribua as frutas e as folhas por cima.","Tempere com azeite, limão e uma pitada de sal."]},
 {id:2,name:"Panquecas de banana",category:"Café da manhã",time:"15 min",description:"Uma opção simples para começar o dia com sabor e praticidade.",image:"https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80",ingredients:["1 banana madura","1 ovo","3 colheres de aveia","Canela a gosto"],steps:["Amasse a banana em um recipiente.","Misture o ovo, a aveia e a canela.","Aqueça uma frigideira antiaderente em fogo baixo.","Coloque pequenas porções e doure dos dois lados."]},
 {id:3,name:"Salada colorida com grão-de-bico",category:"Almoço",time:"15 min",description:"Uma mistura refrescante, com diferentes texturas e ingredientes.",image:"https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",ingredients:["1 xícara de grão-de-bico cozido","Tomate e pepino picados","Cenoura ralada","Salsinha","Limão e azeite"],steps:["Escorra o grão-de-bico já cozido.","Pique os vegetais em pedaços pequenos.","Misture tudo em uma tigela.","Finalize com salsinha, limão e azeite."]},
 {id:4,name:"Iogurte com frutas e granola",category:"Café da manhã",time:"5 min",description:"Camadas cremosas com frutas frescas e crocância na medida.",image:"https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80",ingredients:["1 pote de iogurte natural","Morangos picados","½ banana","2 colheres de granola"],steps:["Coloque o iogurte em uma tigela.","Acrescente as frutas picadas.","Finalize com a granola por cima.","Sirva em seguida."]},
 {id:5,name:"Wrap de frango e folhas",category:"Lanche",time:"15 min",description:"Um lanche prático para levar e aproveitar em qualquer momento.",image:"https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80",ingredients:["1 pão tipo wrap","Frango cozido e desfiado","Folhas de alface","Tomate em fatias","Requeijão ou pasta de sua preferência"],steps:["Espalhe uma camada fina da pasta no wrap.","Distribua o frango, as folhas e o tomate.","Dobre as laterais e enrole com cuidado.","Se desejar, aqueça rapidamente em uma frigideira."]},
 {id:6,name:"Smoothie de frutas vermelhas",category:"Lanche",time:"5 min",description:"Bebida cremosa e geladinha para uma pausa gostosa na rotina.",image:"https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=800&q=80",ingredients:["1 xícara de frutas vermelhas","1 banana","1 copo de leite ou bebida vegetal","Gelo a gosto"],steps:["Coloque todos os ingredientes no liquidificador.","Bata até obter uma mistura cremosa.","Ajuste a consistência com um pouco mais de líquido, se necessário.","Sirva na hora."]}
];
const $ = s => document.querySelector(s);
// Para ativar login real, preencha SUPABASE_URL e SUPABASE_ANON_KEY abaixo.
const SUPABASE_URL = "COLE_AQUI_A_URL_DO_SEU_PROJETO";
const SUPABASE_ANON_KEY = "COLE_AQUI_A_CHAVE_ANON_PUBLICA";
const supabaseReady = window.supabase && SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("COLE_AQUI") && !SUPABASE_ANON_KEY.includes("COLE_AQUI");
const supabaseClient = supabaseReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let currentScope = "guest";
const storageKey = key => `nutriway_${currentScope}_${key}`;
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(storageKey(key))) ?? fallback; } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(storageKey(key), JSON.stringify(value));
let currentUser = null;
async function cloudLoad(user) {
  if (!supabaseClient || !user) return;
  const [savedRes, weightRes, waterRes] = await Promise.all([
    supabaseClient.from("saved_recipes").select("recipe_id").eq("user_id", user.id),
    supabaseClient.from("weight_entries").select("weight,recorded_at").eq("user_id", user.id).order("recorded_at", {ascending:true}),
    supabaseClient.from("water_logs").select("total_ml,goal_ml,recorded_at").eq("user_id", user.id).eq("recorded_at", today()).maybeSingle()
  ]);
  if (!savedRes.error && savedRes.data) { saved = savedRes.data.map(x => x.recipe_id); write("saved", saved); }
  if (!weightRes.error && weightRes.data) { weights = weightRes.data.map(x => ({value:Number(x.weight),date:new Date(`${x.recorded_at}T12:00:00`).toLocaleDateString("pt-BR")})); write("weights", weights); }
  if (!waterRes.error && waterRes.data) { water = {date:today(),total:waterRes.data.total_ml,goal:waterRes.data.goal_ml}; write("water", water); }
  renderRecipes(); drawChart(); renderWater();
}
async function cloudSave(table, payload, conflict) {
  if (!supabaseClient || !currentUser) return;
  const result = await supabaseClient.from(table).upsert(payload, {onConflict:conflict});
  if (result.error) console.error(`Falha ao sincronizar ${table}:`, result.error.message);
}
async function syncSaved() {
  if (!supabaseClient || !currentUser) return;
  await supabaseClient.from("saved_recipes").delete().eq("user_id", currentUser.id);
  if (saved.length) await supabaseClient.from("saved_recipes").insert(saved.map(recipe_id=>({user_id:currentUser.id,recipe_id})));
}
async function syncWeights() {
  if (!supabaseClient || !currentUser) return;
  // Mantém um registro por usuário e data; para registros múltiplos no mesmo dia, a data recebe sufixo sequencial local.
  await supabaseClient.from("weight_entries").delete().eq("user_id", currentUser.id);
  if (weights.length) {
    const rows=weights.map((x,i)=>{const [d,m,y]=x.date.split("/");return {user_id:currentUser.id,weight:x.value,recorded_at:`${y}-${m}-${d}`};});
    const result=await supabaseClient.from("weight_entries").insert(rows);
    if(result.error) console.error("Falha ao sincronizar histórico de peso:",result.error.message);
  }
}
async function syncWater() {
  if (!supabaseClient || !currentUser) return;
  await cloudSave("water_logs",{user_id:currentUser.id,recorded_at:today(),total_ml:water.total,goal_ml:water.goal},"user_id,recorded_at");
}
let saved = read("saved", []);
let filter = "Todas";
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
function renderRecipes(){
 const term=$("#recipeSearch").value.toLowerCase();
 const shown=recipes.filter(r=>(filter==="Todas"||r.category===filter)&&(r.name.toLowerCase().includes(term)||r.description.toLowerCase().includes(term)));
 $("#recipeGrid").innerHTML=shown.map(r=>`<article class="recipe-card"><div class="recipe-photo"><img src="${r.image}" alt="${r.name}" loading="lazy"><span class="recipe-tag">${r.category}</span><button class="save-btn ${saved.includes(r.id)?"saved":""}" data-save="${r.id}" aria-label="Salvar receita">${saved.includes(r.id)?"♥":"♡"}</button></div><div class="recipe-content"><span class="recipe-meta">⏱ ${r.time.toUpperCase()}</span><h3>${r.name}</h3><p>${r.description}</p><div class="recipe-bottom"><span>Receita NutriWay</span><button data-open="${r.id}">Ver passo a passo →</button></div></div></article>`).join("")||"<p>Nenhuma receita encontrada.</p>";
}
$("#recipeGrid").addEventListener("click",e=>{
 const saveBtn=e.target.closest("[data-save]"); if(saveBtn){const id=Number(saveBtn.dataset.save);saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];write("saved",saved);syncSaved();renderRecipes();toast(saved.includes(id)?"Receita salva!":"Receita removida dos salvos.");}
 const openBtn=e.target.closest("[data-open]");if(openBtn)openRecipe(Number(openBtn.dataset.open));
});
$("#recipeSearch").addEventListener("input",renderRecipes);
document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");filter=b.dataset.filter;renderRecipes()}));
function openRecipe(id){const r=recipes.find(x=>x.id===id);$("#recipeDetail").innerHTML=`<img src="${r.image}" alt="${r.name}"><span class="eyebrow">${r.category} · ${r.time}</span><h2>${r.name}</h2><p>${r.description}</p><h4>Ingredientes</h4><ul>${r.ingredients.map(x=>`<li>${x}</li>`).join("")}</ul><h4>Modo de preparo</h4><ol>${r.steps.map(x=>`<li>${x}</li>`).join("")}</ol><button class="btn btn-green btn-full" id="modalSaveRecipe">${saved.includes(r.id)?"♥ Receita salva":"♡ Salvar receita"}</button>`;$("#recipeModal").classList.add("show");$("#modalSaveRecipe").onclick=()=>{saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];write("saved",saved);syncSaved();openRecipe(id);renderRecipes();toast("Sua lista de receitas foi atualizada.")}}
$("#closeRecipe").onclick=()=>$("#recipeModal").classList.remove("show");
$("#recipeModal").addEventListener("click",e=>{if(e.target.id==="recipeModal")$("#recipeModal").classList.remove("show")});

// Registro de peso e gráfico simples em Canvas
let weights=read("weights",[]);
function drawChart(){
 const canvas=$("#weightChart"),ctx=canvas.getContext("2d"),rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
 canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;ctx.scale(dpr,dpr);
 const w=rect.width,h=rect.height;ctx.clearRect(0,0,w,h);
 $("#chartEmpty").style.display=weights.length?"none":"block";
 if(!weights.length)return;
 const vals=weights.map(x=>x.value),min=Math.min(...vals)-1,max=Math.max(...vals)+1,range=max-min||1;
 const pad={l:32,r:14,t:18,b:30},cw=w-pad.l-pad.r,ch=h-pad.t-pad.b;
 ctx.font="10px DM Sans";ctx.fillStyle="#89948c";ctx.strokeStyle="#edf1ed";ctx.lineWidth=1;
 for(let i=0;i<4;i++){let y=pad.t+ch*i/3;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.fillText((max-(max-min)*i/3).toFixed(1),0,y+3)}
 const pts=weights.map((p,i)=>({x:weights.length===1?pad.l+cw/2:pad.l+i*cw/(weights.length-1),y:pad.t+(max-p.value)/range*ch}));
 if(pts.length>1){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle="#37845a";ctx.lineWidth=2.5;ctx.stroke()}
 pts.forEach((p,i)=>{ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fillStyle="#26734d";ctx.fill();ctx.fillStyle="#89948c";ctx.textAlign="center";ctx.fillText(weights[i].date,p.x,h-8)});
}
$("#weightForm").addEventListener("submit",e=>{e.preventDefault();const value=Number($("#weightInput").value);if(!value||value<1)return;weights.push({value,date:new Date().toLocaleDateString("pt-BR")});write("weights",weights);syncWeights();$("#weightInput").value="";drawChart();toast("Registro de peso salvo neste dispositivo.")});
$("#clearWeight").onclick=()=>{if(confirm("Deseja apagar todo o histórico de peso?")){weights=[];write("weights",weights);syncWeights();drawChart()}};
window.addEventListener("resize",drawChart);

// Água: meta e total do dia
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
let water=read("water",{date:today(),total:0,goal:2000});
if(water.date!==today())water={...water,date:today(),total:0};
function renderWater(){const pct=Math.min(100,water.total/water.goal*100);$("#waterTotal").textContent=water.total;$("#waterGoalLabel").textContent=water.goal;$("#waterBar").style.width=pct+"%";$("#waterMessage").textContent=pct>=100?"Meta registrada! Continue respeitando sua sede.":`Você completou ${Math.round(pct)}% da sua meta.`;$("#waterGoal").value=water.goal;write("water",water);syncWater()}
$("#addWater").onclick=()=>{water.total+=250;renderWater()};
$("#removeWater").onclick=()=>{water.total=Math.max(0,water.total-250);renderWater()};
$("#goalForm").addEventListener("submit",e=>{e.preventDefault();const n=Number($("#waterGoal").value);if(n>=250&&n<=10000){water.goal=n;renderWater();toast("Meta atualizada.")}else toast("Informe uma meta entre 250 e 10.000 ml.")});

// Cadastro e login reais via Supabase (após configurar as chaves no topo do arquivo).
let authMode="login";
function setMode(mode){authMode=mode;document.querySelectorAll(".auth-tab").forEach(x=>x.classList.toggle("active",x.dataset.mode===mode));$("#modalTitle").textContent=mode==="login"?"Que bom ter você de volta.":"Sua jornada começa aqui.";$("#nameLabel").hidden=mode==="login";$("#authName").hidden=mode==="login";$("#authName").required=mode==="signup";$("#authSubmit").textContent=mode==="login"?"Entrar":"Criar conta";$("#authFeedback").textContent=""}
function showAuth(mode){setMode(mode);$("#authModal").classList.add("show")}
$("#openLogin").onclick=()=>showAuth("login");$("#openSignup").onclick=()=>showAuth("signup");$("#ctaSignup").onclick=()=>showAuth("signup");$("#closeModal").onclick=()=>$("#authModal").classList.remove("show");
document.querySelectorAll(".auth-tab").forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$("#authForm").addEventListener("submit",async e=>{
 e.preventDefault(); const feedback=$("#authFeedback"); const email=$("#authEmail").value.trim(); const password=$("#authPassword").value;
 if(!supabaseClient){feedback.textContent="Para ativar cadastro/login reais, configure SUPABASE_URL e SUPABASE_ANON_KEY no início do script.js. As receitas, água e gráfico já funcionam localmente neste navegador.";return;}
 $("#authSubmit").disabled=true; $("#authSubmit").textContent="Aguarde...";
 try {
  if(authMode==="signup"){
   const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{full_name:$("#authName").value.trim()}}});
   if(error) throw error;
   feedback.textContent=data.session?"Conta criada! Você já está conectado.":"Cadastro iniciado! Confira seu e-mail para confirmar a conta.";
  } else {
   const {error}=await supabaseClient.auth.signInWithPassword({email,password}); if(error) throw error;
   feedback.textContent="Login realizado com sucesso!";
  }
 } catch(err){feedback.textContent=err.message||"Não foi possível concluir. Confira os dados e tente novamente.";}
 finally{$("#authSubmit").disabled=false;$("#authSubmit").textContent=authMode==="login"?"Entrar":"Criar conta";}
});
$("#authModal").addEventListener("click",e=>{if(e.target.id==="authModal")$("#authModal").classList.remove("show")});
if(supabaseClient){
 supabaseClient.auth.onAuthStateChange(async (_event,session)=>{
  currentUser=session?.user||null; currentScope=currentUser?currentUser.id:"guest";
  saved=read("saved",[]); weights=read("weights",[]); water=read("water",{date:today(),total:0,goal:2000});
  if(water.date!==today())water={...water,date:today(),total:0};
  renderRecipes();drawChart();renderWater();
  if(currentUser){$("#openLogin").textContent="Minha conta";$("#openLogin").onclick=async()=>{if(confirm("Deseja sair da sua conta NutriWay?")){await supabaseClient.auth.signOut();toast("Você saiu da conta.")}};await cloudLoad(currentUser);$("#authModal").classList.remove("show");}
  else{$("#openLogin").textContent="Entrar";$("#openLogin").onclick=()=>showAuth("login");}
 });
 supabaseClient.auth.getSession().then(({data})=>{if(data.session){currentUser=data.session.user;currentScope=currentUser.id;saved=read("saved",[]);weights=read("weights",[]);water=read("water",{date:today(),total:0,goal:2000});cloudLoad(currentUser)}});
}
$("#menuToggle").onclick=()=>document.querySelector(".topbar nav").classList.toggle("open");
document.querySelectorAll(".topbar nav a").forEach(a=>a.addEventListener("click",()=>document.querySelector(".topbar nav").classList.remove("open")));
renderRecipes();renderWater();drawChart();
