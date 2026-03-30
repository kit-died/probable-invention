<template>
  <div>
    <div class="page-header">
      <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;">
        <h1>Content Library</h1>
        <select v-model="selectedMonth" @change="load" style="padding:0.4rem 0.75rem;border:1px solid var(--border);border-radius:6px;">
          <option v-for="m in months" :key="m" :value="m">{{ m }}</option>
        </select>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ Add Content</button>
    </div>

    <div v-if="message" :class="`alert alert-${message.type}`">{{ message.text }}</div>

    <div v-if="content.length === 0" class="empty-state card">
      <p>No content pieces for {{ selectedMonth }}.</p>
      <button class="btn btn-primary" @click="openCreate">Add your first content piece</button>
    </div>

    <div v-else class="card" style="padding:0;">
      <table>
        <thead><tr><th>Content Name</th><th>Location</th><th>Month</th><th>Times Used</th><th>Actions</th></tr></thead>
        <tbody>
          <tr v-for="cp in content" :key="cp.id">
            <td><strong>{{ cp.name }}</strong></td>
            <td>{{ cp.location || '—' }}</td>
            <td>{{ cp.month || '—' }}</td>
            <td style="text-align:center;font-weight:600;">{{ usageCounts[cp.id] || 0 }}</td>
            <td>
              <button class="btn btn-sm btn-secondary" style="margin-right:0.5rem;" @click="openEdit(cp)">Edit</button>
              <button class="btn btn-sm btn-danger" @click="confirmDelete(cp)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="showModal=false">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editing ? 'Edit Content' : 'Add Content Piece' }}</h3>
          <button @click="showModal=false" style="background:none;border:none;font-size:1.4rem;cursor:pointer;">×</button>
        </div>
        <div class="form-group">
          <label>Content Name *</label>
          <input v-model="form.name" placeholder="e.g. Holiday Festival" />
        </div>
        <div class="form-group">
          <label>Location</label>
          <input v-model="form.location" placeholder="e.g. Lake Orion, Educational, Metro Detroit" />
        </div>
        <div class="form-group">
          <label>Month</label>
          <select v-model="form.month">
            <option v-for="m in months" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showModal=false">Cancel</button>
          <button class="btn btn-primary" @click="save">{{ editing ? 'Update' : 'Create' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { get, post, patch, del } = useApi()
const months = ['January','February','March','April','May','June','July','August','September','October','November','December']
const currentMonthName = new Date().toLocaleString('default', { month: 'long' })
const selectedMonth = ref(currentMonthName)

const content = ref<any[]>([])
const usageCounts = ref<Record<string, number>>({})
const showModal = ref(false)
const editing = ref<any>(null)
const message = ref<{ type: string; text: string } | null>(null)
const form = ref({ name: '', location: '', month: currentMonthName })

async function load() {
  content.value = await get<any[]>(`/content?month=${selectedMonth.value}`)
  try { usageCounts.value = await get<Record<string, number>>(`/schedule/usage?month=${selectedMonth.value}`) }
  catch { usageCounts.value = {} }
}
onMounted(load)

function openCreate() { editing.value = null; form.value = { name: '', location: '', month: selectedMonth.value }; showModal.value = true }
function openEdit(cp: any) { editing.value = cp; form.value = { name: cp.name, location: cp.location || '', month: cp.month || selectedMonth.value }; showModal.value = true }

async function save() {
  try {
    if (editing.value) await patch(`/content/${editing.value.id}`, form.value)
    else await post('/content', form.value)
    showModal.value = false
    await load()
    message.value = { type: 'success', text: editing.value ? 'Content updated.' : 'Content created.' }
    setTimeout(() => (message.value = null), 3000)
  } catch { message.value = { type: 'danger', text: 'Failed to save content.' } }
}

async function confirmDelete(cp: any) {
  if (!confirm(`Delete "${cp.name}"? This will unassign it from all schedules.`)) return
  try {
    await del(`/content/${cp.id}`)
    await load()
    message.value = { type: 'success', text: 'Content deleted.' }
    setTimeout(() => (message.value = null), 3000)
  } catch { message.value = { type: 'danger', text: 'Failed to delete content.' } }
}
</script>
