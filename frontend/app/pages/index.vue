<template>
  <div>
    <div class="page-header">
      <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;">
        <h1>📅 Schedule</h1>
        <select v-model="selectedMonth" style="padding:0.4rem 0.75rem;border:1px solid var(--border);border-radius:6px;font-size:0.9rem;">
          <option v-for="m in months" :key="m" :value="m">{{ m }}</option>
        </select>
      </div>
      <div style="display:flex;gap:0.75rem;flex-wrap:wrap;">
        <a :href="`${apiBase}/excel/export?month=${selectedMonth}`" class="btn btn-success" download>⬇️ Export Excel</a>
        <button class="btn btn-primary" @click="showImport=true">⬆️ Import Excel</button>
        <button class="btn btn-secondary" @click="showAddWeek=true">+ Add Week</button>
      </div>
    </div>

    <div v-if="message" :class="`alert alert-${message.type}`" style="margin-bottom:1rem;">{{ message.text }}</div>

    <!-- Color Legend -->
    <div class="legend">
      <div class="legend-group">
        <h4>Week Background</h4>
        <div class="legend-item"><div class="legend-swatch" style="background:#d6d6d6;"></div> Past Week</div>
        <div class="legend-item"><div class="legend-swatch" style="background:#fff9c4;"></div> Current Week</div>
        <div class="legend-item"><div class="legend-swatch" style="background:#e3f2fd;"></div> Future Week</div>
      </div>
      <div class="legend-group">
        <h4>Content Status</h4>
        <div class="legend-item"><div class="legend-swatch" style="background:#d1e7dd;"></div> Posted Content</div>
        <div class="legend-item"><div class="legend-swatch" style="background:#cfe2ff;"></div> Downloaded Content</div>
        <div class="legend-item"><div class="legend-swatch" style="background:#fff3cd;"></div> Planned Content</div>
        <div class="legend-item"><div class="legend-swatch" style="background:#f8d7da;"></div> Unplanned Content</div>
        <div class="legend-item"><div class="legend-swatch" style="background:#e9ecef;"></div> Not Assigned</div>
      </div>
    </div>

    <!-- No agents/no data state -->
    <div v-if="agents.length === 0" class="empty-state card">
      <p>No agents yet. Add agents first to build your schedule.</p>
      <NuxtLink to="/agents" class="btn btn-primary">Go to Agents →</NuxtLink>
    </div>

    <div v-else-if="weeks.length === 0" class="empty-state card">
      <p>No schedule yet for {{ selectedMonth }}.</p>
      <div style="display:flex;gap:1rem;justify-content:center;">
        <button class="btn btn-primary" @click="showAddWeek=true">Add Week</button>
        <button class="btn btn-secondary" @click="showImport=true">Import Excel</button>
      </div>
    </div>

    <!-- Schedule Grid -->
    <div v-else class="schedule-grid card" style="padding:0;overflow:hidden;">
      <table class="schedule-table">
        <thead>
          <tr>
            <th style="min-width:120px;">Week</th>
            <th v-for="agent in agents" :key="agent.id">{{ agent.name }}<br><span style="font-weight:400;opacity:0.85;font-size:0.75rem;">{{ agent.location }}</span></th>
          </tr>
        </thead>
        <tbody>
          <template v-for="week in weeks" :key="week.weekNumber">
            <tr :class="`week-${weekTiming(week)}`">
              <td class="week-label-cell">
                <div style="font-weight:700;">{{ week.weekLabel }}</div>
                <div v-if="week.weekDateRange" style="font-size:0.75rem;opacity:0.7;margin-top:2px;">{{ week.weekDateRange }}</div>
              </td>
              <td v-for="agent in agents" :key="agent.id" style="padding:0;">
                <div
                  class="assignment-cell"
                  :class="`status-${getAssignment(week.weekNumber, agent.id)?.status || 'not_assigned'}`"
                  @click="openAssignment(week, agent)"
                >
                  <div class="content-name">
                    {{ getAssignment(week.weekNumber, agent.id)?.contentPiece?.name || 'Not Assigned' }}
                  </div>
                  <div class="content-status">
                    {{ formatStatus(getAssignment(week.weekNumber, agent.id)?.status || 'not_assigned') }}
                  </div>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!-- Content Usage Summary -->
    <div v-if="contentPieces.length > 0" class="card" style="margin-top:1rem;">
      <h2 style="font-size:1.1rem;margin-bottom:1rem;">Content Library — {{ selectedMonth }}</h2>
      <table>
        <thead><tr><th>Content Name</th><th>Location</th><th style="text-align:right;"># Times Used</th></tr></thead>
        <tbody>
          <tr v-for="cp in contentPieces" :key="cp.id">
            <td>{{ cp.name }}</td>
            <td>{{ cp.location || '—' }}</td>
            <td style="text-align:right;font-weight:600;">{{ usageCounts[cp.id] || 0 }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Assignment Edit Modal -->
    <div v-if="showAssignment" class="modal-overlay" @click.self="showAssignment=false">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ assignmentAgent?.name }} — {{ assignmentWeek?.weekLabel }}</h3>
          <button @click="showAssignment=false" style="background:none;border:none;font-size:1.4rem;cursor:pointer;">×</button>
        </div>
        <div class="form-group">
          <label>Content Piece</label>
          <select v-model="assignmentForm.contentPieceId">
            <option value="">— Not Assigned —</option>
            <option v-for="cp in contentPieces" :key="cp.id" :value="cp.id">{{ cp.name }} ({{ cp.location }})</option>
          </select>
        </div>
        <div class="form-group">
          <label>Status</label>
          <select v-model="assignmentForm.status">
            <option value="not_assigned">Not Assigned</option>
            <option value="planned">Planned</option>
            <option value="downloaded">Downloaded</option>
            <option value="posted">Posted</option>
            <option value="unplanned">Unplanned</option>
          </select>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showAssignment=false">Cancel</button>
          <button class="btn btn-primary" @click="saveAssignment">Save</button>
        </div>
      </div>
    </div>

    <!-- Add Week Modal -->
    <div v-if="showAddWeek" class="modal-overlay" @click.self="showAddWeek=false">
      <div class="modal">
        <div class="modal-header">
          <h3>Add Week to {{ selectedMonth }}</h3>
          <button @click="showAddWeek=false" style="background:none;border:none;font-size:1.4rem;cursor:pointer;">×</button>
        </div>
        <div class="form-group">
          <label>Week Number</label>
          <input type="number" v-model.number="weekForm.weekNumber" min="1" max="6" />
        </div>
        <div class="form-group">
          <label>Week Label (e.g. "Week 1")</label>
          <input type="text" v-model="weekForm.weekLabel" placeholder="Week 1" />
        </div>
        <div class="form-group">
          <label>Date Range (e.g. "3/29-4/4")</label>
          <input type="text" v-model="weekForm.weekDateRange" placeholder="3/29-4/4" />
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showAddWeek=false">Cancel</button>
          <button class="btn btn-primary" @click="createWeekForAllAgents">Create Week</button>
        </div>
      </div>
    </div>

    <!-- Import Modal -->
    <div v-if="showImport" class="modal-overlay" @click.self="showImport=false">
      <div class="modal">
        <div class="modal-header">
          <h3>Import Excel Schedule</h3>
          <button @click="showImport=false" style="background:none;border:none;font-size:1.4rem;cursor:pointer;">×</button>
        </div>
        <div v-if="importResult" :class="`alert alert-${importResult.type}`">{{ importResult.message }}</div>
        <div class="form-group">
          <label>Select Excel File (.xlsx)</label>
          <input type="file" accept=".xlsx,.xls" @change="onFileChange" />
        </div>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem;">
          Expected format: matches the exported schedule layout with MONTH, CONTENT NAME, LOCATION, AGENT NAME columns and weekly grid.
        </p>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showImport=false">Cancel</button>
          <button class="btn btn-primary" :disabled="!selectedFile" @click="doImport">Import</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { get, post, upload } = useApi()
const config = useRuntimeConfig()
const apiBase = config.public.apiBase

const months = ['January','February','March','April','May','June','July','August','September','October','November','December']
const currentMonthName = new Date().toLocaleString('default', { month: 'long' })
const selectedMonth = ref(currentMonthName)

const agents = ref<any[]>([])
const contentPieces = ref<any[]>([])
const assignments = ref<any[]>([])
const usageCounts = ref<Record<string, number>>({})
const message = ref<{ type: string; text: string } | null>(null)

// Derived: unique weeks sorted by weekNumber
const weeks = computed(() => {
  const map = new Map<number, { weekNumber: number; weekLabel: string; weekDateRange: string }>()
  for (const a of assignments.value) {
    if (!map.has(a.weekNumber)) {
      map.set(a.weekNumber, { weekNumber: a.weekNumber, weekLabel: a.weekLabel, weekDateRange: a.weekDateRange || '' })
    }
  }
  return Array.from(map.values()).sort((a, b) => a.weekNumber - b.weekNumber)
})

// Map weekNumber → agentId → assignment
const assignmentMap = computed(() => {
  const m: Record<number, Record<string, any>> = {}
  for (const a of assignments.value) {
    if (!m[a.weekNumber]) m[a.weekNumber] = {}
    m[a.weekNumber][a.agentId] = a
  }
  return m
})

function getAssignment(weekNumber: number, agentId: string) {
  return assignmentMap.value[weekNumber]?.[agentId]
}

function weekTiming(week: { weekDateRange: string; weekLabel: string }): 'past' | 'current' | 'future' {
  const now = new Date()
  const range = week.weekDateRange
  if (!range) return 'future'
  const parts = range.split('-')
  if (parts.length >= 2) {
    const year = now.getFullYear()
    const startParts = parts[0].trim().split('/')
    const startMonth = parseInt(startParts[0])
    const startDay = parseInt(startParts[1])
    const start = new Date(year, startMonth - 1, startDay)

    const endStr = parts[1].trim()
    const endParts = endStr.split('/')
    const endMonth = endParts.length > 1 ? parseInt(endParts[0]) : startMonth
    const endDay = endParts.length > 1 ? parseInt(endParts[1]) : parseInt(endParts[0])
    // Handle year boundary: if end month is before start month, end is in next year
    const endYear = endMonth < startMonth ? year + 1 : year
    const end = new Date(endYear, endMonth - 1, endDay, 23, 59, 59)

    if (now > end) return 'past'
    if (now >= start && now <= end) return 'current'
  }
  return 'future'
}

function formatStatus(s: string) {
  return s.replace(/_/g, ' ')
}

async function loadAll() {
  const [a, c, s] = await Promise.all([
    get<any[]>('/agents'),
    get<any[]>(`/content?month=${selectedMonth.value}`),
    get<any[]>(`/schedule?month=${selectedMonth.value}`),
  ])
  agents.value = a
  contentPieces.value = c
  assignments.value = s
  if (c.length > 0) {
    try {
      usageCounts.value = await get<Record<string, number>>(`/schedule/usage?month=${selectedMonth.value}`)
    } catch { usageCounts.value = {} }
  }
}

watch(selectedMonth, loadAll)
onMounted(loadAll)

// Assignment modal
const showAssignment = ref(false)
const assignmentWeek = ref<any>(null)
const assignmentAgent = ref<any>(null)
const assignmentForm = ref({ contentPieceId: '', status: 'not_assigned' })

function openAssignment(week: any, agent: any) {
  assignmentWeek.value = week
  assignmentAgent.value = agent
  const existing = getAssignment(week.weekNumber, agent.id)
  assignmentForm.value = {
    contentPieceId: existing?.contentPieceId || '',
    status: existing?.status || 'not_assigned',
  }
  showAssignment.value = true
}

async function saveAssignment() {
  const week = assignmentWeek.value
  const agent = assignmentAgent.value
  try {
    await post('/schedule/upsert', {
      month: selectedMonth.value,
      weekNumber: week.weekNumber,
      weekLabel: week.weekLabel,
      weekDateRange: week.weekDateRange || '',
      agentId: agent.id,
      contentPieceId: assignmentForm.value.contentPieceId || undefined,
      status: assignmentForm.value.status,
    })
    showAssignment.value = false
    await loadAll()
  } catch {
    message.value = { type: 'danger', text: 'Failed to save assignment.' }
    setTimeout(() => (message.value = null), 3000)
  }
}

// Add week modal
const showAddWeek = ref(false)
const weekForm = ref({ weekNumber: 1, weekLabel: 'Week 1', weekDateRange: '' })

async function createWeekForAllAgents() {
  try {
    for (const agent of agents.value) {
      await post('/schedule/upsert', {
        month: selectedMonth.value,
        weekNumber: weekForm.value.weekNumber,
        weekLabel: weekForm.value.weekLabel,
        weekDateRange: weekForm.value.weekDateRange,
        agentId: agent.id,
        status: 'not_assigned',
      })
    }
    showAddWeek.value = false
    const nextNum = weekForm.value.weekNumber + 1
    weekForm.value = { weekNumber: nextNum, weekLabel: `Week ${nextNum}`, weekDateRange: '' }
    await loadAll()
  } catch {
    message.value = { type: 'danger', text: 'Failed to create week.' }
    setTimeout(() => (message.value = null), 3000)
  }
}

// Import
const showImport = ref(false)
const selectedFile = ref<File | null>(null)
const importResult = ref<{ type: string; message: string } | null>(null)

function onFileChange(e: Event) {
  selectedFile.value = (e.target as HTMLInputElement).files?.[0] ?? null
}

async function doImport() {
  if (!selectedFile.value) return
  const fd = new FormData()
  fd.append('file', selectedFile.value)
  try {
    const result = await upload<{ agents: number; content: number; assignments: number; errors: string[] }>('/excel/import', fd)
    const msg = `Imported: ${result.agents} agents, ${result.content} content pieces, ${result.assignments} assignments.` + (result.errors.length ? ' Errors: ' + result.errors.join('; ') : '')
    importResult.value = { type: result.errors.length ? 'info' : 'success', message: msg }
    await loadAll()
  } catch {
    importResult.value = { type: 'danger', message: 'Import failed. Please check your file format.' }
  }
}
</script>
