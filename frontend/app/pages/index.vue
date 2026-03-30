<template>
  <div>
    <div class="page-header">
      <h1>Dashboard</h1>
      <div style="display:flex;gap:0.75rem;">
        <a :href="`${apiBase}/excel/export`" class="btn btn-success" download>⬇️ Export Excel</a>
        <button class="btn btn-primary" @click="showImport=true">⬆️ Import Excel</button>
      </div>
    </div>

    <!-- Stats -->
    <div class="stat-cards">
      <div class="stat-card">
        <div class="value">{{ posts.length }}</div>
        <div class="label">Total Posts</div>
      </div>
      <div class="stat-card">
        <div class="value">{{ countByStatus('scheduled') }}</div>
        <div class="label">Scheduled</div>
      </div>
      <div class="stat-card">
        <div class="value">{{ countByStatus('posted') }}</div>
        <div class="label">Posted</div>
      </div>
      <div class="stat-card">
        <div class="value">{{ countByStatus('draft') }}</div>
        <div class="label">Drafts</div>
      </div>
      <div class="stat-card">
        <div class="value">{{ customers.length }}</div>
        <div class="label">Customers</div>
      </div>
    </div>

    <!-- Upcoming posts -->
    <div class="card">
      <h2 style="margin-bottom:1rem;font-size:1.1rem;">Upcoming Scheduled Posts</h2>
      <div v-if="upcoming.length === 0" class="empty-state"><p>No upcoming scheduled posts.</p></div>
      <table v-else>
        <thead>
          <tr><th>Customer</th><th>Platform</th><th>Scheduled</th><th>Content</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in upcoming" :key="p.id">
            <td>{{ p.customer?.name }}</td>
            <td><span :class="`platform-${p.platform}`">{{ p.platform }}</span></td>
            <td>{{ formatDate(p.scheduledAt) }}</td>
            <td style="max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{{ p.content }}</td>
            <td><span :class="`badge badge-${p.status}`">{{ p.status }}</span></td>
          </tr>
        </tbody>
      </table>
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
          Expected columns: Customer, Platform, Content, Status, Scheduled Date, Posted Date, Notes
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
const { get, upload } = useApi()
const config = useRuntimeConfig()
const apiBase = config.public.apiBase

const posts = ref<any[]>([])
const customers = ref<any[]>([])
const showImport = ref(false)
const selectedFile = ref<File | null>(null)
const importResult = ref<{ type: string; message: string } | null>(null)

async function load() {
  [posts.value, customers.value] = await Promise.all([
    get<any[]>('/posts'),
    get<any[]>('/customers'),
  ])
}

onMounted(load)

const upcoming = computed(() =>
  posts.value
    .filter(p => p.status === 'scheduled' && p.scheduledAt)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 10)
)

function countByStatus(s: string) {
  return posts.value.filter(p => p.status === s).length
}

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleString()
}

function onFileChange(e: Event) {
  selectedFile.value = (e.target as HTMLInputElement).files?.[0] ?? null
}

async function doImport() {
  if (!selectedFile.value) return
  const fd = new FormData()
  fd.append('file', selectedFile.value)
  try {
    const result = await upload<{ created: number; errors: string[] }>('/excel/import', fd)
    const msg = `Imported ${result.created} posts.` + (result.errors.length ? ' Errors: ' + result.errors.join('; ') : '')
    importResult.value = { type: result.errors.length ? 'info' : 'success', message: msg }
    await load()
  } catch {
    importResult.value = { type: 'danger', message: 'Import failed. Please check your file format.' }
  }
}
</script>
