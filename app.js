// ============================================================================
// PARTE MENSUAL · CENTROS DE DÍA — single-file SPA
// ============================================================================
import React, { useState, useEffect, useMemo, useCallback,
                createContext, useContext } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, Link,
         useNavigate, useLocation } from 'react-router-dom'
import { createClient } from '@supabase/supabase-js'
import {
  LogIn, LogOut, Plus, Pencil, Trash2, FileDown, FileText,
  Calendar, ChevronRight, AlertCircle, ArrowLeft, Check,
  Users as UsersIcon, ClipboardList, Key, X,
  CheckCircle2, XCircle, Info
} from 'lucide-react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

const h = React.createElement

// ============================================================================
// SUPABASE
// ============================================================================
const SUPABASE_URL  = 'https://kwficjfvyoktoxzoebqs.supabase.co'
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3ZmljamZ2eW9rdG94em9lYnFzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0OTY3NDAsImV4cCI6MjA5MzA3Mjc0MH0.k1iFXYANShoc6FL9WCZD1GRDleUnMR5_YlTLC9SJ8S0'
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: false } })

// ============================================================================
// AUTH
// ============================================================================
const STORAGE_KEY = 'parte_mensual_user'

async function sha256(text) {
  const buf = new TextEncoder().encode(text)
  const hash = await crypto.subtle.digest('SHA-256', buf)
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function login(username, password) {
  const password_hash = await sha256(password)
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, username, rol, nombre_centro, password_hash')
    .eq('username', username.trim().toLowerCase())
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Usuario no encontrado')
  if (data.password_hash !== password_hash) throw new Error('Contraseña incorrecta')
  const user = { id: data.id, username: data.username, rol: data.rol, nombre_centro: data.nombre_centro }
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  return user
}
function logout() { sessionStorage.removeItem(STORAGE_KEY) }
function getUser() {
  try { const r = sessionStorage.getItem(STORAGE_KEY); return r ? JSON.parse(r) : null }
  catch { return null }
}
async function createUser({ username, password, rol, nombre_centro }) {
  const password_hash = await sha256(password)
  const { data, error } = await supabase.from('usuarios')
    .insert({ username: username.trim().toLowerCase(), password_hash, rol, nombre_centro })
    .select().single()
  if (error) throw error
  return data
}
async function listUsers() {
  const { data, error } = await supabase.from('usuarios')
    .select('id, username, rol, nombre_centro, created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
async function deleteUserApi(id) {
  const { error } = await supabase.from('usuarios').delete().eq('id', id)
  if (error) throw error
}
async function resetPassword(id, newPassword) {
  const password_hash = await sha256(newPassword)
  const { error } = await supabase.from('usuarios').update({ password_hash }).eq('id', id)
  if (error) throw error
}

// ============================================================================
// CODIGUERA
// ============================================================================
const CODIGOS = [
  { codigo: 1,  descripcion: 'Inasistencia Injustificada/Carp. Méd. No Válida' },
  { codigo: 2,  descripcion: 'Inasistencia Justificada' },
  { codigo: 3,  descripcion: 'Tarde Injustificada Sin Devolución' },
  { codigo: 4,  descripcion: 'Tarde Injustificada Con Devolución' },
  { codigo: 5,  descripcion: 'Tarde Justificada' },
  { codigo: 6,  descripcion: 'Franco Compensatorio' },
  { codigo: 7,  descripcion: 'Suspensión' },
  { codigo: 8,  descripcion: 'Comisión' },
  { codigo: 9,  descripcion: 'Compensatorio por maternidad' },
  { codigo: 10, descripcion: 'Licencia por Salud período corto' },
  { codigo: 11, descripcion: 'Licencia por Salud período largo' },
  { codigo: 12, descripcion: 'Licencia por Salud Accidente de trabajo' },
  { codigo: 13, descripcion: 'Licencia por familiar enfermo' },
  { codigo: 14, descripcion: 'Licencia por Maternidad' },
  { codigo: 15, descripcion: 'Home Office' },
  { codigo: 17, descripcion: 'Dispensa Laboral - Fuero Sindical - Delegados' },
  { codigo: 18, descripcion: 'Licencia por donación de sangre' },
  { codigo: 19, descripcion: 'Licencia por adopción' },
  { codigo: 21, descripcion: 'Licencia por matrimonio' },
  { codigo: 22, descripcion: 'Licencia por duelo' },
  { codigo: 23, descripcion: 'Licencia por nacimiento de hijo' },
  { codigo: 24, descripcion: 'Licencia por matrimonio de hijo' },
  { codigo: 25, descripcion: 'Licencia por examen' },
  { codigo: 26, descripcion: 'Licencia sin goce de sueldo' },
  { codigo: 27, descripcion: 'Licencia con goce de sueldo' },
  { codigo: 28, descripcion: 'Descanso Compensatorio Semanal' },
  { codigo: 30, descripcion: 'Licencia profiláctica' },
  { codigo: 31, descripcion: 'Licencia Anual cargo 2019' },
  { codigo: 32, descripcion: 'Licencia preventiva por emergencia sanitaria' },
  { codigo: 33, descripcion: 'Licencia por salud período largo 50%' },
  { codigo: 34, descripcion: 'Licencia por salud período largo sin goce' },
  { codigo: 35, descripcion: 'Carga Pública y/o Concurso Público' },
  { codigo: 36, descripcion: 'Suspensión provisoria' },
  { codigo: 37, descripcion: '1er. Año Dcrto 3711/11' },
  { codigo: 38, descripcion: 'Privado de la libertad' },
  { codigo: 39, descripcion: 'Apercibimiento por faltas' },
  { codigo: 40, descripcion: 'Suspensión por faltas' },
  { codigo: 41, descripcion: 'Falta Justificada por razones de fuerza mayor' },
  { codigo: 42, descripcion: 'Tarde Justif. x fuerza mayor/Desinfección' },
  { codigo: 43, descripcion: '2do. Año Dcrto 3711/11' },
  { codigo: 44, descripcion: 'Licencia por salud excedida' },
  { codigo: 45, descripcion: 'Licencia gremial con goce de haberes' },
  { codigo: 46, descripcion: 'Licencia gremial sin goce de haberes' },
  { codigo: 47, descripcion: 'Receso Escuela' },
  { codigo: 48, descripcion: 'Omisión de marcación injustificada' },
  { codigo: 49, descripcion: 'Evento deportivo con goce' },
  { codigo: 50, descripcion: 'Evento deportivo sin goce' },
  { codigo: 51, descripcion: 'Adhesión al paro por 24 hs.' },
  { codigo: 52, descripcion: 'Licencia por capacitación con goce 100%' },
  { codigo: 53, descripcion: 'Licencia por capacitación sin goce' },
  { codigo: 54, descripcion: 'Licencia por capacitación con goce 50%' },
  { codigo: 55, descripcion: "Tarde Justificada c/resolución (+60')" },
  { codigo: 56, descripcion: 'Abandono de tareas más de una hora (AT+)' },
  { codigo: 57, descripcion: 'Abandono de tareas menos de una hora (AT-)' },
  { codigo: 58, descripcion: 'Licencia por cargos Electivos sin goce de sueldo' },
  { codigo: 59, descripcion: 'Lic. Integración grupo fliar S/G de sueldo' },
  { codigo: 60, descripcion: 'Suspensión por Abandono de Tareas (S.A.T.)' },
  { codigo: 65, descripcion: 'Licencia Sanitaria (Dcto 4257)' },
  { codigo: 66, descripcion: 'Docente Suplente sin Actividad' },
  { codigo: 67, descripcion: 'Licencia Anual cargo 2017' },
  { codigo: 69, descripcion: 'Alta médica' },
  { codigo: 70, descripcion: 'Licencia Art. 32 inc. "r" Violencia de Género' },
  { codigo: 71, descripcion: 'Omisión de marcación justificada' },
  { codigo: 72, descripcion: 'Licencia Anual cargo 2018' },
  { codigo: 76, descripcion: 'Festividad Religiosa' },
  { codigo: 77, descripcion: 'Examen Ginecológico' },
  { codigo: 78, descripcion: 'Salida anticipada paro de transporte' },
  { codigo: 80, descripcion: 'Baja, Renuncia, Jubilación o Cesantía' },
  { codigo: 81, descripcion: 'Pasividad Anticipada Voluntaria P.A.V.' },
  { codigo: 86, descripcion: 'Licencia por Examen Materia Final' },
  { codigo: 99, descripcion: 'Presente' },
  { codigo: 100, descripcion: 'Licencia Anual 2022' },
  { codigo: 101, descripcion: 'Licencia Anual 2023' },
  { codigo: 102, descripcion: 'Licencia Anual 2024' },
  { codigo: 103, descripcion: 'Receso Administrativo Elencos Estables' },
  { codigo: 104, descripcion: 'Licencia Anual cargo 2025' },
]
const CODIGOS_PRESENTE = new Set([3, 4, 5, 15, 42, 48, 55, 71, 78, 99])
const novedadDeCodigo = c => CODIGOS_PRESENTE.has(Number(c)) ? 'PRESENTE' : 'AUSENTE'
const descripcionDeCodigo = c => (CODIGOS.find(x => x.codigo === Number(c))?.descripcion || '')
const conceptoDeCodigo = c => {
  if (novedadDeCodigo(c) === 'PRESENTE') return 'horas normales'
  return descripcionDeCodigo(c).split('.')[0].trim()
}

// ============================================================================
// FECHAS
// ============================================================================
function ymd(date) {
  if (typeof date === 'string') return date.slice(0, 10)
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
function parseYmd(s) { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d) }
function rangosSeIntersectan(aIni, aFin, bIni, bFin) {
  return aIni <= bFin && bIni <= aFin
}
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
               'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
function nombreMesDeRango(desde, hasta) {
  if (!desde) return ''
  const d = parseYmd(desde)
  if (!hasta) return `${MESES[d.getMonth()]} ${d.getFullYear()}`
  const hd = parseYmd(hasta)
  const same = hd.getMonth()===d.getMonth() && hd.getFullYear()===d.getFullYear()
  if (same) return `${MESES[d.getMonth()]} ${d.getFullYear()}`
  return `${MESES[d.getMonth()]} ${d.getFullYear()} - ${MESES[hd.getMonth()]} ${hd.getFullYear()}`
}
function formatPeriodo(fI, fF) {
  if (!fF || fI === fF) {
    const [y,m,d] = fI.split('-').map(Number)
    return `${d}/${m}/${y}`
  }
  const pad = s => { const [y,m,d]=s.split('-').map(Number); return `${String(d).padStart(2,'0')}/${String(m).padStart(2,'0')}/${y}` }
  return `${pad(fI)} al ${pad(fF)}`
}

// ============================================================================
// DATA (CRUD)
// ============================================================================
async function listAgentes(userId) {
  const { data, error } = await supabase.from('agentes').select('*').eq('user_id', userId).order('nombre')
  if (error) throw error
  return data
}
async function createAgente(userId, agente) {
  const { data, error } = await supabase.from('agentes').insert({ ...agente, user_id: userId }).select().single()
  if (error) throw error
  return data
}
async function updateAgente(id, agente) {
  const { data, error } = await supabase.from('agentes').update(agente).eq('id', id).select().single()
  if (error) throw error
  return data
}
async function deleteAgente(id) {
  const { error } = await supabase.from('agentes').delete().eq('id', id)
  if (error) throw error
}
async function listRegistrosPeriodo(userId, desde, hasta) {
  const { data, error } = await supabase.from('registros').select('*')
    .eq('user_id', userId).lte('fecha_inicio', hasta).gte('fecha_fin', desde)
    .order('fecha_inicio')
  if (error) throw error
  return data
}
async function createRegistro(userId, reg) {
  const { data: existentes, error: errLoad } = await supabase.from('registros')
    .select('id, fecha_inicio, fecha_fin').eq('user_id', userId).eq('agente_id', reg.agente_id)
  if (errLoad) throw errLoad
  for (const e of existentes) {
    if (rangosSeIntersectan(reg.fecha_inicio, reg.fecha_fin, e.fecha_inicio, e.fecha_fin))
      throw new Error(`Ya existe un registro para este agente que se superpone con ${e.fecha_inicio} → ${e.fecha_fin}`)
  }
  const { data, error } = await supabase.from('registros').insert({ ...reg, user_id: userId }).select().single()
  if (error) throw error
  return data
}
async function deleteRegistro(id) {
  const { error } = await supabase.from('registros').delete().eq('id', id)
  if (error) throw error
}

// ============================================================================
// PDF
// ============================================================================
function ordenarRegistros(regs, agentes) {
  const byId = Object.fromEntries(agentes.map(a => [a.id, a]))
  return [...regs].sort((a, b) => {
    const A = byId[a.agente_id]?.nombre || ''
    const B = byId[b.agente_id]?.nombre || ''
    if (A !== B) return A.localeCompare(B, 'es')
    return a.fecha_inicio.localeCompare(b.fecha_inicio)
  })
}
function buildDescripcion(r) {
  if (r.informado_en && r.informado_en.trim() !== '') return `Informado en CDD ${r.informado_en.trim()}`
  return r.descripcion || ''
}
function buildConcepto(r) {
  if (r.informado_en && r.informado_en.trim() !== '') return ''
  return r.concepto || conceptoDeCodigo(r.codigo)
}
function buildNovedad(r) {
  if (r.informado_en && r.informado_en.trim() !== '') return ''
  return r.novedad || novedadDeCodigo(r.codigo)
}
function drawHeader(doc, pageWidth, marginX, centroDeDia, periodoDesde, periodoHasta) {
  const top = 12
  // Izquierda
  doc.setFillColor(30, 64, 175); doc.circle(marginX + 4, top + 4, 3, 'F')
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(80, 80, 80)
  doc.text('Secretaría de', marginX + 9, top + 2.5)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(30, 64, 175)
  doc.text('Políticas Sociales', marginX + 9, top + 5.6)
  doc.text('y Desarrollo Humano', marginX + 9, top + 8.8)
  // Centro
  const cx = pageWidth / 2
  doc.setFillColor(220, 38, 38); doc.roundedRect(cx - 9, top, 18, 11, 1.5, 1.5, 'F')
  doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(255, 255, 255)
  doc.text('CÓRDOBA', cx, top + 5, { align: 'center' })
  doc.text('CAPITAL', cx, top + 8.5, { align: 'center' })
  // Derecha
  const rightX = pageWidth - marginX - 50
  doc.setFillColor(30, 64, 175); doc.rect(rightX, top + 1.5, 8, 8, 'F')
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(30, 64, 175)
  doc.text('Municipalidad', rightX + 10, top + 4.5)
  doc.setFont('helvetica', 'bold'); doc.text('de Córdoba', rightX + 10, top + 8)
  // Barra
  const barTop = top + 16
  doc.setFillColor(255, 255, 255); doc.setDrawColor(30, 64, 175); doc.setLineWidth(0.3)
  doc.rect(marginX, barTop, pageWidth - 2 * marginX, 7, 'S')
  const barWidth = pageWidth - 2 * marginX
  const colW = barWidth / 3
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(30, 64, 175)
  doc.text('INDIVIDUALIZACIÓN DEL AGENTE', marginX + colW / 2, barTop + 4.7, { align: 'center' })
  doc.text((centroDeDia || '').toUpperCase(), marginX + colW + colW / 2, barTop + 4.7, { align: 'center' })
  doc.text(`MES: ${nombreMesDeRango(periodoDesde, periodoHasta)}`,
           marginX + 2 * colW + colW / 2, barTop + 4.7, { align: 'center' })
}
async function generarPDF({ centroDeDia, periodoDesde, periodoHasta, registros, agentes }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const marginX = 8
  const ordenados = ordenarRegistros(registros, agentes)
  const byId = Object.fromEntries(agentes.map(a => [a.id, a]))
  const body = ordenados.map(r => {
    const ag = byId[r.agente_id] || {}
    return [
      String(ag.legajo || ''), String(ag.cuit || ''), String(ag.cargo || ''), String(ag.nombre || ''),
      formatPeriodo(r.fecha_inicio, r.fecha_fin),
      buildNovedad(r), buildConcepto(r),
      r.informado_en ? '' : String(r.codigo),
      buildDescripcion(r),
    ]
  })
  const head = [['LEGAJO','CUIT','CARGO','NOMBRE','DÍA / PERÍODO','NOVEDAD','CONCEPTO','CÓDIGO','DESCRIPCIÓN']]
  const HEADER_BOTTOM = 38
  autoTable(doc, {
    startY: HEADER_BOTTOM, head, body, theme: 'grid',
    margin: { left: marginX, right: marginX, top: HEADER_BOTTOM, bottom: 12 },
    styles: { font: 'helvetica', fontSize: 7, cellPadding: 1.4,
      lineColor: [180,180,180], lineWidth: 0.1, textColor: [30,30,30], valign: 'middle' },
    headStyles: { fillColor: [255,255,255], textColor: [30,64,175], fontStyle: 'bold',
      halign: 'center', lineColor: [30,64,175], lineWidth: 0.2, fontSize: 7.5 },
    columnStyles: {
      0: { cellWidth: 18, halign: 'center' }, 1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 38 }, 3: { cellWidth: 50 }, 4: { cellWidth: 32, halign: 'center' },
      5: { cellWidth: 20, halign: 'center' }, 6: { cellWidth: 26 },
      7: { cellWidth: 14, halign: 'center' }, 8: { cellWidth: 'auto' },
    },
    didDrawPage: () => {
      drawHeader(doc, pageWidth, marginX, centroDeDia, periodoDesde, periodoHasta)
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120, 120, 120)
      doc.text(String(doc.internal.getNumberOfPages()), pageWidth / 2, pageHeight - 5, { align: 'center' })
    }
  })
  return doc
}
async function descargarPDF(opts) {
  const doc = await generarPDF(opts)
  const safeCentro = (opts.centroDeDia || 'centro').replace(/[^\w\-]+/g, '_')
  doc.save(`parte-mensual-${safeCentro}-${opts.periodoDesde}-${opts.periodoHasta}.pdf`)
}
async function previsualizarPDF(opts) {
  const doc = await generarPDF(opts)
  return doc.output('bloburl')
}

// ============================================================================
// TOAST CONTEXT
// ============================================================================
const ToastCtx = createContext(null)
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const remove = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), [])
  const push = useCallback((kind, message) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(t => [...t, { id, kind, message }])
    setTimeout(() => remove(id), 4500)
  }, [remove])
  const api = { success: m => push('success', m), error: m => push('error', m), info: m => push('info', m) }
  return h(ToastCtx.Provider, { value: api },
    children,
    h('div', { className: 'fixed top-4 right-4 z-50 flex flex-col gap-2 w-80' },
      toasts.map(t => h('div', {
        key: t.id,
        className: `fade-up flex items-start gap-3 px-4 py-3 rounded-lg shadow-card border bg-white ${
          t.kind==='error'?'border-red-200':t.kind==='success'?'border-emerald-200':'border-ink-200'}`
      },
        t.kind==='success' && h(CheckCircle2, { className:'w-5 h-5 text-emerald-600 shrink-0' }),
        t.kind==='error'   && h(XCircle,      { className:'w-5 h-5 text-red-600 shrink-0' }),
        t.kind==='info'    && h(Info,         { className:'w-5 h-5 text-ink-500 shrink-0' }),
        h('div', { className:'text-sm text-ink-800 flex-1' }, t.message),
        h('button', { onClick:() => remove(t.id), className:'text-ink-400 hover:text-ink-700' },
          h(X, { className:'w-4 h-4' }))
      ))
    )
  )
}
function useToast() {
  const c = useContext(ToastCtx)
  if (!c) throw new Error('useToast fuera de ToastProvider')
  return c
}

// ============================================================================
// MODAL
// ============================================================================
function Modal({ open, onClose, title, children, footer, wide = false }) {
  if (!open) return null
  return h('div', {
    className:'fixed inset-0 z-40 grid place-items-center p-4 bg-ink-950/40 backdrop-blur-sm fade-up',
    onClick: onClose
  },
    h('div', {
      className:`bg-white rounded-xl shadow-card border border-ink-200 w-full ${wide?'max-w-3xl':'max-w-lg'}`,
      onClick: e => e.stopPropagation()
    },
      h('div', { className:'flex items-center justify-between px-6 py-4 border-b border-ink-200/70' },
        h('h2', { className:'font-display text-lg font-semibold text-ink-900' }, title),
        h('button', { onClick:onClose, className:'text-ink-400 hover:text-ink-700' },
          h(X, { className:'w-5 h-5' }))),
      h('div', { className:'p-6' }, children),
      footer && h('div', { className:'px-6 py-4 border-t border-ink-200/70 bg-ink-50/50 rounded-b-xl flex items-center justify-end gap-2' }, footer)
    )
  )
}

// ============================================================================
// APP SHELL
// ============================================================================
function AppShell({ children }) {
  const user = getUser()
  const nav = useNavigate()
  const loc = useLocation()
  const handleLogout = () => { logout(); nav('/login', { replace: true }) }
  const navItems = [
    { to: '/', label: 'Reporte', icon: FileText },
    { to: '/agentes', label: 'Agentes', icon: ClipboardList },
  ]
  if (user?.rol === 'admin') navItems.push({ to: '/usuarios', label: 'Usuarios', icon: UsersIcon })
  return h('div', { className:'min-h-screen flex flex-col' },
    h('header', { className:'bg-white border-b border-ink-200/70 sticky top-0 z-30 backdrop-blur-sm bg-white/85' },
      h('div', { className:'max-w-[1400px] mx-auto px-6 h-16 flex items-center justify-between' },
        h('div', { className:'flex items-center gap-8' },
          h(Link, { to:'/', className:'flex items-center gap-2.5' },
            h('div', { className:'w-8 h-8 rounded-md bg-ink-900 grid place-items-center text-white' },
              h('span', { className:'font-display font-semibold text-sm' }, 'P')),
            h('div', { className:'leading-tight' },
              h('div', { className:'font-display font-semibold text-[15px] text-ink-900' }, 'Parte Mensual'),
              h('div', { className:'text-[10.5px] text-ink-500 font-mono uppercase tracking-widest' },
                user?.nombre_centro || 'Centro de día'))),
          h('nav', { className:'flex items-center gap-1' },
            navItems.map(it => {
              const active = loc.pathname === it.to
              return h(Link, {
                key: it.to, to: it.to,
                className: `px-3 py-1.5 rounded-md text-sm flex items-center gap-2 transition-colors ${
                  active?'bg-ink-900 text-white':'text-ink-700 hover:bg-ink-100'}`
              },
                h(it.icon, { className:'w-4 h-4' }), it.label)
            })
          )
        ),
        h('div', { className:'flex items-center gap-3' },
          h('div', { className:'text-right leading-tight' },
            h('div', { className:'text-sm font-medium text-ink-800' }, user?.username),
            h('div', { className:'text-[10.5px] text-ink-500 uppercase tracking-wider font-mono' }, user?.rol)),
          h('button', { onClick: handleLogout, className:'btn btn-ghost', title:'Cerrar sesión' },
            h(LogOut, { className:'w-4 h-4' }))
        )
      )
    ),
    h('main', { className:'flex-1 max-w-[1400px] w-full mx-auto px-6 py-8' }, children),
    h('footer', { className:'border-t border-ink-200/70 py-4 text-center text-xs text-ink-400 font-mono' },
      'Sistema de Parte Mensual · Centros de Día')
  )
}

// ============================================================================
// LOGIN PAGE
// ============================================================================
function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()
  async function handleSubmit(e) {
    e.preventDefault()
    setErr(''); setLoading(true)
    try { await login(username, password); nav('/', { replace: true }) }
    catch (ex) { setErr(ex.message || 'Error al iniciar sesión') }
    finally { setLoading(false) }
  }
  return h('div', { className:'min-h-screen grid lg:grid-cols-2' },
    h('div', { className:'hidden lg:flex relative bg-ink-950 text-white p-12 flex-col justify-between overflow-hidden' },
      h('div', {
        className:'absolute inset-0 opacity-25',
        style:{ background:'radial-gradient(800px at 30% 20%, #c2410c33, transparent 60%), radial-gradient(600px at 80% 80%, #1e40af33, transparent 60%)' }
      }),
      h('div', { className:'relative' },
        h('div', { className:'step-pill text-ink-400' },
          h('span', { className:'w-1.5 h-1.5 rounded-full bg-accent-500' }),
          'Sistema interno · Municipalidad de Córdoba'),
        h('h1', { className:'font-display text-5xl font-semibold mt-8 leading-[1.05] tracking-tight' },
          'Parte Mensual', h('br'),
          h('span', { className:'italic text-ink-300' }, 'de agentes')),
        h('p', { className:'text-ink-300 mt-6 max-w-sm leading-relaxed' },
          'Generación de reportes oficiales para Centros de Día — ausentismo, presentismo y novedades en formato PDF.')
      ),
      h('div', { className:'relative font-mono text-[11px] text-ink-500 uppercase tracking-widest' },
        'v1.0 · Subsecretaría de Capital Humano')
    ),
    h('div', { className:'flex items-center justify-center p-8 bg-ink-50' },
      h('form', { onSubmit:handleSubmit, className:'w-full max-w-sm fade-up' },
        h('div', { className:'step-pill mb-3' },
          h('span', { className:'w-1.5 h-1.5 rounded-full bg-ink-900' }), 'Iniciar sesión'),
        h('h2', { className:'font-display text-3xl font-semibold text-ink-900 mb-2' }, 'Bienvenido'),
        h('p', { className:'text-ink-600 mb-8 text-sm' }, 'Ingresá con tus credenciales para continuar.'),
        h('div', { className:'space-y-4' },
          h('div', null,
            h('label', { className:'label' }, 'Usuario'),
            h('input', { className:'input', autoFocus:true, value:username,
              onChange:e=>setUsername(e.target.value), required:true })),
          h('div', null,
            h('label', { className:'label' }, 'Contraseña'),
            h('input', { className:'input', type:'password', value:password,
              onChange:e=>setPassword(e.target.value), required:true })),
          err && h('div', { className:'flex gap-2 items-start text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3' },
            h(AlertCircle, { className:'w-4 h-4 mt-0.5 shrink-0' }),
            h('span', null, err)),
          h('button', { className:'btn btn-primary w-full', disabled:loading },
            h(LogIn, { className:'w-4 h-4' }), loading?'Ingresando…':'Ingresar')
        ),
        h('div', { className:'mt-8 text-xs text-ink-500 font-mono' },
          'Usuario inicial: ',
          h('span', { className:'text-ink-800' }, 'admin'),
          ' · contraseña: ',
          h('span', { className:'text-ink-800' }, 'admin123'))
      )
    )
  )
}

// ============================================================================
// AGENTES PAGE
// ============================================================================
function AgentesPage() {
  const user = getUser()
  const toast = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ legajo:'', cuit:'', cargo:'', nombre:'' })
  const [filtro, setFiltro] = useState('')

  async function reload() {
    setLoading(true)
    try { setItems(await listAgentes(user.id)) }
    catch (e) { toast.error(e.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { reload() }, [])
  function openCreate() { setForm({ legajo:'', cuit:'', cargo:'', nombre:'' }); setModal({ mode:'create' }) }
  function openEdit(a) {
    setForm({ legajo:a.legajo, cuit:a.cuit, cargo:a.cargo, nombre:a.nombre })
    setModal({ mode:'edit', agente:a })
  }
  async function save(e) {
    e.preventDefault()
    try {
      if (modal.mode === 'create') { await createAgente(user.id, form); toast.success('Agente creado') }
      else { await updateAgente(modal.agente.id, form); toast.success('Agente actualizado') }
      setModal(null); reload()
    } catch (ex) { toast.error(ex.message) }
  }
  async function remove(a) {
    if (!confirm(`¿Eliminar agente "${a.nombre}"? Se borrarán también sus registros.`)) return
    try { await deleteAgente(a.id); toast.success('Agente eliminado'); reload() }
    catch (ex) { toast.error(ex.message) }
  }
  const filtered = items.filter(a => {
    const t = filtro.toLowerCase().trim()
    if (!t) return true
    return [a.legajo, a.cuit, a.cargo, a.nombre].some(v => String(v||'').toLowerCase().includes(t))
  })

  return h(AppShell, null,
    h('div', { className:'flex items-end justify-between mb-6' },
      h('div', null,
        h('div', { className:'step-pill mb-2' },
          h('span', { className:'w-1.5 h-1.5 rounded-full bg-ink-900' }), 'Catálogo'),
        h('h1', { className:'font-display text-3xl font-semibold text-ink-900' }, 'Agentes'),
        h('p', { className:'text-ink-600 mt-1 text-sm' },
          'Personal del centro de día — datos que aparecerán en cada reporte.')),
      h('button', { className:'btn btn-primary', onClick:openCreate },
        h(Plus, { className:'w-4 h-4' }), 'Nuevo agente')),
    h('div', { className:'card overflow-hidden' },
      h('div', { className:'px-4 py-3 border-b border-ink-200/70 flex items-center gap-3' },
        h('input', { className:'input max-w-xs', placeholder:'Buscar por nombre, legajo, CUIT…',
          value:filtro, onChange:e=>setFiltro(e.target.value) }),
        h('div', { className:'text-xs text-ink-500 font-mono ml-auto' }, `${filtered.length} de ${items.length}`)),
      loading
        ? h('div', { className:'p-12 text-center text-ink-500' }, 'Cargando…')
        : filtered.length === 0
          ? h('div', { className:'p-12 text-center' },
              h(ClipboardList, { className:'w-10 h-10 text-ink-300 mx-auto mb-3' }),
              h('p', { className:'text-ink-600' }, 'No hay agentes cargados todavía.'),
              h('button', { className:'btn btn-primary mt-4', onClick:openCreate },
                h(Plus, { className:'w-4 h-4' }), 'Crear el primer agente'))
          : h('table', { className:'w-full text-sm' },
              h('thead', { className:'bg-ink-50 text-[11px] uppercase tracking-wider text-ink-500' },
                h('tr', null,
                  h('th', { className:'text-left py-2 px-4 font-medium' }, 'Legajo'),
                  h('th', { className:'text-left py-2 px-4 font-medium' }, 'CUIT'),
                  h('th', { className:'text-left py-2 px-4 font-medium' }, 'Cargo'),
                  h('th', { className:'text-left py-2 px-4 font-medium' }, 'Nombre'),
                  h('th', { className:'w-20' }))),
              h('tbody', null,
                filtered.map(a => h('tr', { key:a.id, className:'border-t border-ink-100 hover:bg-ink-50/60' },
                  h('td', { className:'py-2.5 px-4 font-mono text-ink-700' }, a.legajo),
                  h('td', { className:'py-2.5 px-4 font-mono text-ink-700' }, a.cuit),
                  h('td', { className:'py-2.5 px-4 text-ink-700' }, a.cargo),
                  h('td', { className:'py-2.5 px-4 font-medium text-ink-900' }, a.nombre),
                  h('td', { className:'py-2.5 px-4 text-right' },
                    h('button', { className:'btn btn-ghost !p-1.5', onClick:()=>openEdit(a), title:'Editar' },
                      h(Pencil, { className:'w-4 h-4' })),
                    h('button', { className:'btn btn-ghost !p-1.5 text-red-600', onClick:()=>remove(a), title:'Eliminar' },
                      h(Trash2, { className:'w-4 h-4' })))
                ))
              ))
    ),
    h(Modal, {
      open: !!modal, onClose: () => setModal(null),
      title: modal?.mode==='create' ? 'Nuevo agente' : 'Editar agente',
      footer: h(React.Fragment, null,
        h('button', { className:'btn btn-secondary', onClick: () => setModal(null) }, 'Cancelar'),
        h('button', { className:'btn btn-primary', form:'agente-form' }, 'Guardar'))
    },
      h('form', { id:'agente-form', onSubmit:save, className:'grid grid-cols-2 gap-4' },
        h('div', null,
          h('label', { className:'label' }, 'Legajo'),
          h('input', { className:'input', value:form.legajo,
            onChange:e=>setForm({ ...form, legajo:e.target.value }), required:true })),
        h('div', null,
          h('label', { className:'label' }, 'CUIT'),
          h('input', { className:'input', value:form.cuit, placeholder:'XX-XXXXXXXX-X',
            onChange:e=>setForm({ ...form, cuit:e.target.value }), required:true })),
        h('div', { className:'col-span-2' },
          h('label', { className:'label' }, 'Cargo'),
          h('input', { className:'input', value:form.cargo,
            placeholder:'Ej: 1219 PROFESIONAL NIVEL 19',
            onChange:e=>setForm({ ...form, cargo:e.target.value }), required:true })),
        h('div', { className:'col-span-2' },
          h('label', { className:'label' }, 'Nombre completo'),
          h('input', { className:'input', value:form.nombre, placeholder:'APELLIDO Nombre',
            onChange:e=>setForm({ ...form, nombre:e.target.value.toUpperCase() }), required:true }))
      )
    )
  )
}

// ============================================================================
// USUARIOS PAGE (admin)
// ============================================================================
function UsuariosPage() {
  const me = getUser()
  const toast = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ username:'', password:'', rol:'usuario', nombre_centro:'' })
  const [newPass, setNewPass] = useState('')

  if (me?.rol !== 'admin') return h(Navigate, { to:'/', replace:true })

  async function reload() {
    setLoading(true)
    try { setItems(await listUsers()) }
    catch (e) { toast.error(e.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { reload() }, [])
  async function saveCreate(e) {
    e.preventDefault()
    if (!form.username || !form.password) return
    try { await createUser(form); toast.success('Usuario creado'); setModal(null); setForm({ username:'',password:'',rol:'usuario',nombre_centro:'' }); reload() }
    catch (ex) { toast.error(ex.message) }
  }
  async function saveReset(e) {
    e.preventDefault()
    try { await resetPassword(modal.user.id, newPass); toast.success('Contraseña actualizada'); setModal(null); setNewPass('') }
    catch (ex) { toast.error(ex.message) }
  }
  async function remove(u) {
    if (u.id === me.id) return toast.error('No podés eliminarte a vos mismo.')
    if (!confirm(`¿Eliminar usuario "${u.username}"?`)) return
    try { await deleteUserApi(u.id); toast.success('Usuario eliminado'); reload() }
    catch (ex) { toast.error(ex.message) }
  }

  return h(AppShell, null,
    h('div', { className:'flex items-end justify-between mb-6' },
      h('div', null,
        h('div', { className:'step-pill mb-2' },
          h('span', { className:'w-1.5 h-1.5 rounded-full bg-ink-900' }), 'Administración'),
        h('h1', { className:'font-display text-3xl font-semibold text-ink-900' }, 'Usuarios'),
        h('p', { className:'text-ink-600 mt-1 text-sm' }, 'Cada usuario representa a un centro de día.')),
      h('button', { className:'btn btn-primary',
        onClick:() => { setForm({ username:'',password:'',rol:'usuario',nombre_centro:'' }); setModal({ mode:'create' }) } },
        h(Plus, { className:'w-4 h-4' }), 'Nuevo usuario')),
    h('div', { className:'card overflow-hidden' },
      loading
        ? h('div', { className:'p-12 text-center text-ink-500' }, 'Cargando…')
        : items.length === 0
          ? h('div', { className:'p-12 text-center' },
              h(UsersIcon, { className:'w-10 h-10 text-ink-300 mx-auto mb-3' }),
              h('p', { className:'text-ink-600' }, 'No hay usuarios.'))
          : h('table', { className:'w-full text-sm' },
              h('thead', { className:'bg-ink-50 text-[11px] uppercase tracking-wider text-ink-500' },
                h('tr', null,
                  h('th', { className:'text-left py-2 px-4 font-medium' }, 'Usuario'),
                  h('th', { className:'text-left py-2 px-4 font-medium' }, 'Centro de día'),
                  h('th', { className:'text-left py-2 px-4 font-medium' }, 'Rol'),
                  h('th', { className:'w-32' }))),
              h('tbody', null,
                items.map(u => h('tr', { key:u.id, className:'border-t border-ink-100' },
                  h('td', { className:'py-2.5 px-4 font-medium text-ink-900' }, u.username),
                  h('td', { className:'py-2.5 px-4 text-ink-700' }, u.nombre_centro || '—'),
                  h('td', { className:'py-2.5 px-4' },
                    h('span', { className:`badge ${u.rol==='admin' ? 'bg-accent-100 text-accent-700 border border-accent-100' : 'bg-ink-100 text-ink-700 border border-ink-200'}` }, u.rol)),
                  h('td', { className:'py-2.5 px-4 text-right' },
                    h('button', { className:'btn btn-ghost !p-1.5',
                      onClick:() => { setNewPass(''); setModal({ mode:'reset', user:u }) },
                      title:'Cambiar contraseña' },
                      h(Key, { className:'w-4 h-4' })),
                    h('button', { className:'btn btn-ghost !p-1.5 text-red-600',
                      onClick:() => remove(u), title:'Eliminar', disabled: u.id===me.id },
                      h(Trash2, { className:'w-4 h-4' })))
                ))
              ))
    ),
    h(Modal, {
      open: modal?.mode === 'create', onClose: () => setModal(null), title: 'Nuevo usuario',
      footer: h(React.Fragment, null,
        h('button', { className:'btn btn-secondary', onClick: () => setModal(null) }, 'Cancelar'),
        h('button', { className:'btn btn-primary', form:'user-form' }, 'Crear'))
    },
      h('form', { id:'user-form', onSubmit:saveCreate, className:'space-y-4' },
        h('div', null,
          h('label', { className:'label' }, 'Usuario (login)'),
          h('input', { className:'input', value:form.username,
            onChange:e=>setForm({ ...form, username:e.target.value }), required:true })),
        h('div', null,
          h('label', { className:'label' }, 'Contraseña'),
          h('input', { className:'input', type:'password', value:form.password,
            onChange:e=>setForm({ ...form, password:e.target.value }), required:true })),
        h('div', null,
          h('label', { className:'label' }, 'Nombre del Centro de Día'),
          h('input', { className:'input', value:form.nombre_centro, placeholder:'Ej: EL HORNERO',
            onChange:e=>setForm({ ...form, nombre_centro:e.target.value }), required:true })),
        h('div', null,
          h('label', { className:'label' }, 'Rol'),
          h('select', { className:'input', value:form.rol,
            onChange:e=>setForm({ ...form, rol:e.target.value }) },
            h('option', { value:'usuario' }, 'Usuario'),
            h('option', { value:'admin' }, 'Administrador')))
      )
    ),
    h(Modal, {
      open: modal?.mode === 'reset', onClose: () => setModal(null),
      title: `Cambiar contraseña de ${modal?.user?.username || ''}`,
      footer: h(React.Fragment, null,
        h('button', { className:'btn btn-secondary', onClick: () => setModal(null) }, 'Cancelar'),
        h('button', { className:'btn btn-primary', form:'reset-form' }, 'Actualizar'))
    },
      h('form', { id:'reset-form', onSubmit:saveReset },
        h('label', { className:'label' }, 'Nueva contraseña'),
        h('input', { className:'input', type:'password', value:newPass,
          onChange:e=>setNewPass(e.target.value), required:true, minLength:4 }))
    )
  )
}

// ============================================================================
// REPORTE PAGE
// ============================================================================
function StepTab({ n, label, active, done, onClick }) {
  return h('button', {
    onClick,
    className: `flex items-center gap-2 px-2.5 py-1.5 rounded-md transition-colors ${
      active ? 'bg-ink-900 text-white' : done ? 'text-ink-700 hover:bg-ink-100' : 'text-ink-400'}`
  },
    h('span', {
      className: `w-5 h-5 rounded-full grid place-items-center text-[10px] ${
        active ? 'bg-white text-ink-900' : done ? 'bg-emerald-500 text-white' : 'border border-current'}`
    }, done ? h(Check, { className:'w-3 h-3' }) : n),
    label
  )
}
function Stat({ label, value, mono, accent }) {
  const accentClasses = accent==='emerald' ? 'text-emerald-700'
                      : accent==='amber'   ? 'text-amber-700'
                      : 'text-ink-900'
  return h('div', { className:'card px-4 py-3' },
    h('div', { className:'text-[10.5px] uppercase tracking-wider text-ink-500 font-mono' }, label),
    h('div', { className:`mt-0.5 ${mono ? 'font-mono text-sm' : 'font-display text-2xl font-semibold'} ${accentClasses}` }, value)
  )
}
function ReportePage() {
  const user = getUser()
  const toast = useToast()
  const today = new Date()
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const lastOfMonth = new Date(today.getFullYear(), today.getMonth()+1, 0)

  const [desde, setDesde] = useState(ymd(firstOfMonth))
  const [hasta, setHasta] = useState(ymd(lastOfMonth))
  const [step, setStep] = useState(1)
  const [agentes, setAgentes] = useState([])
  const [registros, setRegistros] = useState([])
  const [loading, setLoading] = useState(false)
  const [filtroAgente, setFiltroAgente] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)
  const emptyReg = { agente_id:'', fecha_inicio:'', fecha_fin:'', codigo:99, descripcion:'', concepto:'', novedad:'PRESENTE', informado_en:'', rangoActivo:false }
  const [form, setForm] = useState({ ...emptyReg })

  async function loadData() {
    setLoading(true)
    try {
      const [ag, regs] = await Promise.all([
        listAgentes(user.id), listRegistrosPeriodo(user.id, desde, hasta)
      ])
      setAgentes(ag); setRegistros(regs)
    } catch (e) { toast.error(e.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { if (step >= 2) loadData() }, [desde, hasta, step])

  function avanzar() {
    if (!desde || !hasta) return toast.error('Seleccioná ambas fechas.')
    if (parseYmd(desde) > parseYmd(hasta)) return toast.error('La fecha "desde" no puede ser mayor que "hasta".')
    setStep(2)
  }
  function openCreateModal() { setForm({ ...emptyReg, fecha_inicio: desde, fecha_fin: desde }); setModalOpen(true) }
  function setCodigo(c) {
    const cn = Number(c)
    setForm(f => ({ ...f, codigo: cn,
      descripcion: descripcionDeCodigo(cn), concepto: conceptoDeCodigo(cn), novedad: novedadDeCodigo(cn) }))
  }
  async function guardarRegistro(e) {
    e.preventDefault()
    if (!form.agente_id) return toast.error('Seleccioná un agente.')
    if (!form.fecha_inicio) return toast.error('Falta fecha.')
    if (!form.codigo) return toast.error('Falta código.')
    const fIni = form.fecha_inicio
    const fFin = form.rangoActivo ? form.fecha_fin : form.fecha_inicio
    if (!fFin) return toast.error('Falta fecha hasta.')
    if (parseYmd(fIni) > parseYmd(fFin)) return toast.error('Rango inválido: "desde" > "hasta".')
    if (parseYmd(fIni) < parseYmd(desde) || parseYmd(fFin) > parseYmd(hasta))
      return toast.error('El rango cae fuera del período seleccionado.')
    try {
      await createRegistro(user.id, {
        agente_id: form.agente_id, fecha_inicio: fIni, fecha_fin: fFin,
        codigo: Number(form.codigo), descripcion: form.descripcion, concepto: form.concepto,
        novedad: form.novedad, informado_en: form.informado_en || null
      })
      toast.success('Registro guardado'); setModalOpen(false); loadData()
    } catch (ex) { toast.error(ex.message) }
  }
  async function eliminar(reg) {
    if (!confirm('¿Eliminar este registro?')) return
    try { await deleteRegistro(reg.id); toast.success('Registro eliminado'); loadData() }
    catch (ex) { toast.error(ex.message) }
  }
  async function handleDescargar() {
    if (registros.length === 0) return toast.error('No hay registros para exportar.')
    try {
      await descargarPDF({ centroDeDia: user.nombre_centro, periodoDesde: desde, periodoHasta: hasta, registros, agentes })
      toast.success('PDF descargado')
    } catch (e) { toast.error(e.message) }
  }
  async function handlePreview() {
    if (registros.length === 0) return toast.error('No hay registros para exportar.')
    try {
      const url = await previsualizarPDF({ centroDeDia: user.nombre_centro, periodoDesde: desde, periodoHasta: hasta, registros, agentes })
      setPreviewUrl(url)
    } catch (e) { toast.error(e.message) }
  }

  const ordenados = useMemo(() => ordenarRegistros(registros, agentes), [registros, agentes])
  const visibles = ordenados.filter(r => !filtroAgente || r.agente_id === filtroAgente)
  const agentesById = Object.fromEntries(agentes.map(a => [a.id, a]))
  const totalPresentes = registros.filter(r => r.novedad === 'PRESENTE').length
  const totalAusentes  = registros.filter(r => r.novedad === 'AUSENTE').length

  return h(AppShell, null,
    h('div', { className:'mb-8' },
      h('div', { className:'step-pill mb-2' },
        h('span', { className:'w-1.5 h-1.5 rounded-full bg-ink-900' }), 'Reporte mensual'),
      h('h1', { className:'font-display text-3xl font-semibold text-ink-900' },
        step === 1 ? 'Definir período' : `Carga de novedades · ${nombreMesDeRango(desde, hasta)}`),
      h('p', { className:'text-ink-600 mt-1 text-sm' },
        step === 1 ? 'Indicá el rango de fechas que cubrirá el parte mensual.'
                   : 'Cargá registros para cada agente y luego generá el PDF.')
    ),
    h('div', { className:'flex items-center gap-3 mb-8 text-xs font-mono uppercase tracking-widest' },
      h(StepTab, { n:1, label:'Período', active: step===1, done: step>1, onClick:() => setStep(1) }),
      h(ChevronRight, { className:'w-3.5 h-3.5 text-ink-300' }),
      h(StepTab, { n:2, label:'Carga de datos', active: step===2, done: step>2,
        onClick:() => step >= 2 && setStep(2) }),
      h(ChevronRight, { className:'w-3.5 h-3.5 text-ink-300' }),
      h(StepTab, { n:3, label:'Generar PDF', active: step===2 && registros.length>0, done:false })
    ),
    step === 1 && h('div', { className:'card p-8 max-w-2xl fade-up' },
      h('div', { className:'flex items-center gap-2 mb-6 text-ink-900' },
        h(Calendar, { className:'w-5 h-5' }),
        h('h2', { className:'font-display text-xl font-semibold' }, 'Rango del reporte')),
      h('div', { className:'grid grid-cols-2 gap-4' },
        h('div', null,
          h('label', { className:'label' }, 'Desde'),
          h('input', { type:'date', className:'input', value:desde, onChange:e=>setDesde(e.target.value) })),
        h('div', null,
          h('label', { className:'label' }, 'Hasta'),
          h('input', { type:'date', className:'input', value:hasta, onChange:e=>setHasta(e.target.value) }))
      ),
      h('div', { className:'mt-6 p-4 rounded-lg bg-ink-50 border border-ink-200/70' },
        h('div', { className:'text-xs uppercase tracking-wider text-ink-500 font-mono mb-1' }, 'Período seleccionado'),
        h('div', { className:'text-ink-900 font-display text-lg' }, nombreMesDeRango(desde, hasta) || '—')),
      h('div', { className:'mt-6 flex justify-end' },
        h('button', { className:'btn btn-primary', onClick:avanzar },
          'Continuar', h(ChevronRight, { className:'w-4 h-4' })))
    ),
    step === 2 && h('div', { className:'space-y-6 fade-up' },
      h('div', { className:'grid grid-cols-1 lg:grid-cols-4 gap-4' },
        h(Stat, { label:'Período', value:`${formatPeriodo(desde,desde)} → ${formatPeriodo(hasta,hasta)}`, mono:true }),
        h(Stat, { label:'Registros', value: registros.length }),
        h(Stat, { label:'Presentes', value: totalPresentes, accent:'emerald' }),
        h(Stat, { label:'Ausentes',  value: totalAusentes,  accent:'amber' })
      ),
      h('div', { className:'card overflow-hidden' },
        h('div', { className:'px-4 py-3 border-b border-ink-200/70 flex items-center gap-3 flex-wrap' },
          h('button', { className:'btn btn-ghost', onClick:() => setStep(1) },
            h(ArrowLeft, { className:'w-4 h-4' }), 'Cambiar período'),
          h('select', { className:'input max-w-xs', value:filtroAgente,
            onChange:e=>setFiltroAgente(e.target.value) },
            h('option', { value:'' }, 'Todos los agentes'),
            agentes.map(a => h('option', { key:a.id, value:a.id }, a.nombre))),
          h('div', { className:'ml-auto flex items-center gap-2' },
            h('button', { className:'btn btn-secondary', onClick:handlePreview, disabled: registros.length===0 },
              h(FileText, { className:'w-4 h-4' }), 'Previsualizar PDF'),
            h('button', { className:'btn btn-primary', onClick:handleDescargar, disabled: registros.length===0 },
              h(FileDown, { className:'w-4 h-4' }), 'Descargar PDF'),
            h('button', { className:'btn btn-primary', onClick:openCreateModal, disabled: agentes.length===0 },
              h(Plus, { className:'w-4 h-4' }), 'Nuevo registro')
          )
        ),
        agentes.length === 0 && h('div', { className:'p-6 m-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-sm flex gap-3 items-start' },
          h(AlertCircle, { className:'w-5 h-5 shrink-0' }),
          h('div', null,
            'No hay agentes cargados. Andá a ',
            h('a', { href:'/agentes', className:'underline' }, 'Agentes'),
            ' y creá al menos uno.')),
        loading
          ? h('div', { className:'p-12 text-center text-ink-500' }, 'Cargando…')
          : visibles.length === 0
            ? h('div', { className:'p-12 text-center' },
                h(FileText, { className:'w-10 h-10 text-ink-300 mx-auto mb-3' }),
                h('p', { className:'text-ink-600' }, 'Sin registros aún para este período.'))
            : h('div', { className:'overflow-x-auto' },
                h('table', { className:'w-full text-sm' },
                  h('thead', { className:'bg-ink-50 text-[11px] uppercase tracking-wider text-ink-500' },
                    h('tr', null,
                      h('th', { className:'text-left py-2 px-3 font-medium' }, 'Agente'),
                      h('th', { className:'text-left py-2 px-3 font-medium' }, 'Día / Período'),
                      h('th', { className:'text-left py-2 px-3 font-medium' }, 'Novedad'),
                      h('th', { className:'text-left py-2 px-3 font-medium' }, 'Concepto'),
                      h('th', { className:'text-center py-2 px-3 font-medium' }, 'Cód.'),
                      h('th', { className:'text-left py-2 px-3 font-medium' }, 'Descripción'),
                      h('th', { className:'w-10' }))),
                  h('tbody', null,
                    visibles.map(r => {
                      const a = agentesById[r.agente_id]
                      const isPresent = r.novedad === 'PRESENTE'
                      return h('tr', { key:r.id, className:'border-t border-ink-100 hover:bg-ink-50/60' },
                        h('td', { className:'py-2.5 px-3' },
                          h('div', { className:'font-medium text-ink-900' }, a?.nombre),
                          h('div', { className:'text-xs text-ink-500 font-mono' }, `${a?.legajo} · ${a?.cargo}`)),
                        h('td', { className:'py-2.5 px-3 font-mono text-ink-700' }, formatPeriodo(r.fecha_inicio, r.fecha_fin)),
                        h('td', { className:'py-2.5 px-3' },
                          r.informado_en
                            ? h('span', { className:'badge bg-blue-50 text-blue-700 border border-blue-200' }, 'INFORMADO')
                            : isPresent
                              ? h('span', { className:'badge badge-present' }, 'PRESENTE')
                              : h('span', { className:'badge badge-absent' }, 'AUSENTE')),
                        h('td', { className:'py-2.5 px-3 text-ink-700' }, r.concepto),
                        h('td', { className:'py-2.5 px-3 text-center font-mono' }, r.informado_en ? '—' : r.codigo),
                        h('td', { className:'py-2.5 px-3 text-ink-700' },
                          r.informado_en
                            ? h('em', { className:'text-blue-700' }, `Informado en CDD ${r.informado_en}`)
                            : r.descripcion),
                        h('td', { className:'py-2.5 px-3' },
                          h('button', { className:'btn btn-ghost !p-1.5 text-red-600', onClick:() => eliminar(r), title:'Eliminar' },
                            h(Trash2, { className:'w-4 h-4' }))))
                    })
                  )
                )
              )
      )
    ),
    h(Modal, {
      open: modalOpen, onClose: () => setModalOpen(false), wide:true, title:'Nuevo registro',
      footer: h(React.Fragment, null,
        h('button', { className:'btn btn-secondary', onClick: () => setModalOpen(false) }, 'Cancelar'),
        h('button', { className:'btn btn-primary', form:'reg-form' }, 'Guardar'))
    },
      h('form', { id:'reg-form', onSubmit:guardarRegistro, className:'grid grid-cols-2 gap-4' },
        h('div', { className:'col-span-2' },
          h('label', { className:'label' }, 'Agente'),
          h('select', { className:'input', value:form.agente_id,
            onChange:e=>setForm({ ...form, agente_id:e.target.value }), required:true },
            h('option', { value:'' }, '— Seleccionar —'),
            agentes.map(a => h('option', { key:a.id, value:a.id },
              `${a.nombre} · ${a.legajo} · ${a.cargo}`)))),
        h('div', { className:'col-span-2' },
          h('label', { className:'flex items-center gap-2 text-sm text-ink-700 cursor-pointer select-none' },
            h('input', { type:'checkbox', checked:form.rangoActivo,
              onChange:e=>setForm({ ...form, rangoActivo:e.target.checked }) }),
            'Rango de fechas')),
        h('div', null,
          h('label', { className:'label' }, form.rangoActivo ? 'Desde' : 'Día'),
          h('input', { type:'date', className:'input', min:desde, max:hasta, value:form.fecha_inicio,
            onChange:e=>setForm({ ...form, fecha_inicio:e.target.value }), required:true })),
        form.rangoActivo && h('div', null,
          h('label', { className:'label' }, 'Hasta'),
          h('input', { type:'date', className:'input', min:desde, max:hasta, value:form.fecha_fin,
            onChange:e=>setForm({ ...form, fecha_fin:e.target.value }), required:true })),
        h('div', { className: form.rangoActivo ? '' : 'col-span-1' },
          h('label', { className:'label' }, 'Código'),
          h('select', { className:'input font-mono', value:form.codigo,
            onChange:e=>setCodigo(e.target.value), required:true },
            CODIGOS.map(c => h('option', { key:c.codigo, value:c.codigo },
              `${String(c.codigo).padStart(3,' ')} — ${c.descripcion}`)))),
        !form.rangoActivo && h('div', null,
          h('label', { className:'label' }, 'Novedad'),
          h('input', { className:'input bg-ink-50', value:form.novedad, disabled:true })),
        h('div', { className:'col-span-2' },
          h('label', { className:'label' }, 'Concepto'),
          h('input', { className:'input', value:form.concepto,
            placeholder:'Ej: horas normales / Franco compensatorio',
            onChange:e=>setForm({ ...form, concepto:e.target.value }) })),
        h('div', { className:'col-span-2' },
          h('label', { className:'label' }, 'Descripción'),
          h('textarea', { className:'input min-h-[64px]', value:form.descripcion,
            placeholder:'Editable - ej: Presente, falla técnica de reloj',
            onChange:e=>setForm({ ...form, descripcion:e.target.value }) })),
        h('div', { className:'col-span-2 pt-2 border-t border-ink-200/70' },
          h('label', { className:'label' }, 'Informado en otro Centro de Día (opcional)'),
          h('input', { className:'input', value:form.informado_en,
            placeholder:'Ej: Paseo de las Artes',
            onChange:e=>setForm({ ...form, informado_en:e.target.value }) }),
          h('p', { className:'text-xs text-ink-500 mt-1' },
            'Si se completa, en el PDF aparecerá ',
            h('em', null, `"Informado en CDD ${form.informado_en || '[NOMBRE]'}"`),
            ' y las celdas Novedad/Concepto/Código quedan vacías para esa fila.'))
      )
    ),
    h(Modal, {
      open: !!previewUrl, onClose: () => setPreviewUrl(null),
      title: 'Previsualización del PDF', wide: true,
      footer: h(React.Fragment, null,
        h('button', { className:'btn btn-secondary', onClick: () => setPreviewUrl(null) }, 'Cerrar'),
        h('button', { className:'btn btn-primary', onClick: handleDescargar },
          h(FileDown, { className:'w-4 h-4' }), 'Descargar'))
    },
      previewUrl && h('iframe', {
        src: previewUrl, className:'w-full h-[70vh] rounded-lg border border-ink-200'
      })
    )
  )
}

// ============================================================================
// APP ROOT
// ============================================================================
function Private({ children }) {
  const u = getUser()
  const loc = useLocation()
  if (!u) return h(Navigate, { to:'/login', replace:true, state:{ from: loc } })
  return children
}
function App() {
  return h(ToastProvider, null,
    h(Routes, null,
      h(Route, { path:'/login', element: h(LoginPage) }),
      h(Route, { path:'/', element: h(Private, null, h(ReportePage)) }),
      h(Route, { path:'/agentes', element: h(Private, null, h(AgentesPage)) }),
      h(Route, { path:'/usuarios', element: h(Private, null, h(UsuariosPage)) }),
      h(Route, { path:'*', element: h(Navigate, { to:'/', replace:true }) })
    )
  )
}

// Bootstrap
document.getElementById('loader')?.remove()
const root = createRoot(document.getElementById('root'))
root.render(h(React.StrictMode, null, h(BrowserRouter, null, h(App))))
