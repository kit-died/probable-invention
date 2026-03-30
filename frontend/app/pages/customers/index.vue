<template>
  <div>
    <div class="page-header">
      <h1>Customers</h1>
      <button class="btn btn-primary" @click="openCreate">+ Add Customer</button>
    </div>

    <div v-if="message" :class="`alert alert-${message.type}`">{{ message.text }}</div>

    <div v-if="customers.length === 0" class="empty-state card">
      <p>No customers yet.</p>
      <button class="btn btn-primary" @click="openCreate">Add your first customer</button>
    </div>

    <div v-else class="card" style="padding:0;">
      <table>
        <thead><tr><th>Name</th><th>Description</th><th>Social Accounts</th><th>Actions</th></tr></thead>
        <tbody>
          <tr v-for="c in customers" :key="c.id">
            <td><strong>{{ c.name }}</strong></td>
            <td>{{ c.description || '—' }}</td>
            <td>
              <span v-for="sa in (c.socialAccounts || [])" :key="sa.platform"
                style="margin-right:0.5rem;font-size:0.8rem;" :class="`platform-${sa.platform}`">
                {{ sa.platform }}: {{ sa.handle }}
              </span>
              <span v-if="!c.socialAccounts?.length" style="color:var(--text-muted)">—</span>
            </td>
            <td>
              <button class="btn btn-sm btn-secondary" style="margin-right:0.5rem;" @click="openEdit(c)">Edit</button>
              <button class="btn btn-sm btn-danger" @click="confirmDelete(c)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create/Edit Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal=false">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editing ? 'Edit Customer' : 'Add Customer' }}</h3>
          <button @click="showModal=false" style="background:none;border:none;font-size:1.4rem;cursor:pointer;">×</button>
        </div>
        <div class="form-group">
          <label>Name *</label>
          <input v-model="form.name" placeholder="Customer name" />
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea v-model="form.description" placeholder="Brief description"></textarea>
        </div>
        <div class="form-group">
          <label>Social Accounts</label>
          <div v-for="(sa, i) in form.socialAccounts" :key="i" style="display:flex;gap:0.5rem;margin-bottom:0.5rem;">
            <select v-model="sa.platform" style="flex:1;padding:0.5rem;border:1px solid var(--border);border-radius:6px;">
              <option v-for="p in platforms" :key="p" :value="p">{{ p }}</option>
            </select>
            <input v-model="sa.handle" placeholder="@handle" style="flex:2;padding:0.5rem;border:1px solid var(--border);border-radius:6px;" />
            <button class="btn btn-sm btn-danger" @click="form.socialAccounts.splice(i,1)">×</button>
          </div>
          <button class="btn btn-sm btn-secondary" @click="addSocialAccount">+ Add Account</button>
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
const platforms = ['facebook','instagram','twitter','linkedin','tiktok']

const customers = ref<any[]>([])
const showModal = ref(false)
const editing = ref<any>(null)
const message = ref<{ type: string; text: string } | null>(null)
const form = ref({ name: '', description: '', socialAccounts: [] as any[] })

async function load() { customers.value = await get<any[]>('/customers') }
onMounted(load)

function openCreate() {
  editing.value = null
  form.value = { name: '', description: '', socialAccounts: [] }
  showModal.value = true
}
function openEdit(c: any) {
  editing.value = c
  form.value = { name: c.name, description: c.description || '', socialAccounts: JSON.parse(JSON.stringify(c.socialAccounts || [])) }
  showModal.value = true
}
function addSocialAccount() { form.value.socialAccounts.push({ platform: 'facebook', handle: '' }) }

async function save() {
  try {
    if (editing.value) await patch(`/customers/${editing.value.id}`, form.value)
    else await post('/customers', form.value)
    showModal.value = false
    await load()
    message.value = { type: 'success', text: editing.value ? 'Customer updated.' : 'Customer created.' }
    setTimeout(() => message.value = null, 3000)
  } catch { message.value = { type: 'danger', text: 'Failed to save customer.' } }
}

async function confirmDelete(c: any) {
  if (!confirm(`Delete customer "${c.name}"? This will also delete all their posts.`)) return
  try {
    await del(`/customers/${c.id}`)
    await load()
    message.value = { type: 'success', text: 'Customer deleted.' }
    setTimeout(() => message.value = null, 3000)
  } catch { message.value = { type: 'danger', text: 'Failed to delete customer.' } }
}
</script>
