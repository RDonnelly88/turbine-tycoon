import { SITE } from "@/lib/site";

/**
 * The game used to be called Spark Spread, and lived at another address. A
 * browser keeps what's saved at each address apart, so the old one has to hand
 * it over: it sends people on to the same page here, with their game after the
 * # in the link, where no server sees it.
 */
const OLD = ["playsparkspread.vercel.app", "spark-spread-theta.vercel.app"];
const OURS = "spark-spread.";
const GAME = `${OURS}kelpie`;
const KEPT = `${OURS}kept`;
const DONE = `${OURS}moved`;

/**
 * Runs in <head> before anything reads what's saved. It's only taken in once.
 * Anything already here stays, unless it's a game that hasn't got as far.
 */
export const HANDOVER = `(function(){try{
var s=localStorage,h=location.hash;
if(${JSON.stringify(OLD)}.indexOf(location.hostname)>-1){
var all={};for(var i=0;i<s.length;i++){var k=s.key(i);if(k.indexOf("${OURS}")===0)all[k]=s.getItem(k)}
location.replace("${SITE}"+location.pathname+location.search+"#moved="+encodeURIComponent(JSON.stringify(all)));return}
if(h.indexOf("#moved=")!==0)return;
history.replaceState(history.state,"",location.pathname+location.search);
if(s.getItem("${DONE}"))return;
var sent=JSON.parse(decodeURIComponent(h.slice(7))),day=function(v){try{return JSON.parse(v).day||0}catch(e){return 0}};
var further=day(sent["${GAME}"])>day(s.getItem("${GAME}"));
for(var n in sent){if(n.indexOf("${OURS}")!==0||typeof sent[n]!=="string")continue;
if(n==="${GAME}"||n==="${KEPT}"?further:s.getItem(n)===null)s.setItem(n,sent[n])}
s.setItem("${DONE}","1")}catch(e){}})()`;
