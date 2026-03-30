<template>
  <div>
    <div class="page-header">
      <h1>Agents</h1>
      <button class="btn btn-primary" @click="openCreate">+ Add Agent</button>
    </div>

    <div v-if="message" :class="`alert alert-${message.type}`">{{ message.text }}</div>

    <div v-if="agents.length === 0" class="empty-state card">
      <p>No agents yet.</p>
      <button class="btn btn-primary" @click="openCreate">Add your first agent</button>
    </div>

    <div v-else class="card" style="padding:0;">
      <table>
        <thead><tr><th>Name</th><th>Location</th><th>Actions</th></tr></thead>
        <tbody>
          <tr v-for="a in agents" :key="a.id">
            <td><strong>{{ a.name }}</strong></td>
            <td>{{ a.location || '—' }}</td>
            <td>
              <button class="btn btn-sm btn-secondary" style="margin-right:0.5rem;" @click="openEdit(a)">Edit</button>
              <button class="btn btn-sm btn-danger" @click="confirmDelete(a)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="showModal=false">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editing ? 'Edit Agent' : 'Add Agent' }}</h3>
          <button @click="showModal=false" style="background:none;border:none;font-size:1.4rem;cursor:pointer;">×</button>
        </div>
        <div class="form-group">
          <label>Name *</label>
          <input v-model="form.name" placeholder="e.g. Bruce Wayne" />
        </div>
        <div class="form-group">
          <label>Location</label>
          <input v-model="form.location" placeholder="e.g. Lake Orion" />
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
const agents = ref<any[]>([])
const showModal = ref(false)
const editing = ref<any>(null)
const message = ref<{ type: string; text: string } | null>(null)
const form = ref({ name: '', location: '' })

async function load() { agents.value = await get<any[]>('/agents') }
onMounted(load)

function openCreate() { editing.value = null; form.value = { name: '', location: '' }; showModal.value = true }
function openEdit(a: any) { editing.value = a; form.value = { name: a.name, location: a.location || '' }; showModal.value = true }

async function save() {
  try {
    if (editing.value) await patch(`/agents/${editing.value.id}`, form.value)
    else await post('/agents', form.value)
    showModal.value = false
    await load()
    message.value = { type: 'success', text: editing.value ? 'Agent updated.' : 'Agent created.' }
    setTimeout(() => (message.value = null), 3000)
  } catch { message.value = { type: 'danger', text: 'Failed to save agent.' } }
}

async function confirmDelete(a: any) {
  if (!confirm(`Delete agent "${a.name}"? This will also remove their schedule assignments.`)) return
  try {
    await del(`/agents/${a.id}`)
    await load()
    message.value = { type: 'success', text: 'Agent deleted.' }
    setTimeout(() => (message.value = null), 3000)
  } catch { message.value = { type: 'danger', text: 'Failed to delete agent.' } }
}
</script>
