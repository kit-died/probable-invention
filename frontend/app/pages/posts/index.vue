<template>
  <div>
    <div class="page-header">
      <h1>Posts</h1>
      <div style="display:flex;gap:0.75rem;">
        <a :href="`${apiBase}/excel/export${filterCustomerId ? '?customerId='+filterCustomerId : ''}`" class="btn btn-success" download>⬇️ Export</a>
        <button class="btn btn-primary" @click="openCreate">+ New Post</button>
      </div>
    </div>

    <div v-if="message" :class="`alert alert-${message.type}`">{{ message.text }}</div>

    <!-- Filters -->
    <div class="filters">
      <select v-model="filterCustomerId" @change="load">
        <option value="">All Customers</option>
        <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <select v-model="filterStatus" @change="load">
        <option value="">All Statuses</option>
        <option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
      </select>
      <select v-model="filterPlatform" @change="load">
        <option value="">All Platforms</option>
        <option v-for="p in platforms" :key="p" :value="p">{{ p }}</option>
      </select>
    </div>

    <div v-if="posts.length === 0" class="empty-state card">
      <p>No posts found.</p>
    </div>

    <div v-else class="card" style="padding:0;overflow:auto;">
      <table>
        <thead>
          <tr><th>Customer</th><th>Platform</th><th>Content</th><th>Status</th><th>Scheduled</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in posts" :key="p.id">
            <td>{{ p.customer?.name }}</td>
            <td><span :class="`platform-${p.platform}`">{{ p.platform }}</span></td>
            <td style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" :title="p.content">{{ p.content }}</td>
            <td>
              <select :value="p.status" @change="updateStatus(p, ($event.target as HTMLSelectElement).value)" class="badge" :class="`badge-${p.status}`" style="border:none;cursor:pointer;font-size:0.75rem;font-weight:600;padding:0.25rem 0.6rem;border-radius:12px;">
                <option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
              </select>
            </td>
            <td>{{ formatDate(p.scheduledAt) }}</td>
            <td>
              <button class="btn btn-sm btn-secondary" style="margin-right:0.4rem;" @click="openEdit(p)">Edit</button>
              <button class="btn btn-sm btn-danger" @click="deletePost(p)">Del</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Post Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal=false">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editing ? 'Edit Post' : 'New Post' }}</h3>
          <button @click="showModal=false" style="background:none;border:none;font-size:1.4rem;cursor:pointer;">×</button>
        </div>
        <div class="form-group">
          <label>Customer *</label>
          <select v-model="form.customerId">
            <option value="">Select customer</option>
            <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>Platform *</label>
          <select v-model="form.platform">
            <option v-for="p in platforms" :key="p" :value="p">{{ p }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>Content *</label>
          <textarea v-model="form.content" placeholder="Post content..." rows="4"></textarea>
        </div>
        <div class="form-group">
          <label>Status</label>
          <select v-model="form.status">
            <option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>Scheduled Date/Time</label>
          <input type="datetime-local" v-model="form.scheduledAt" />
        </div>
        <div class="form-group">
          <label>Posted Date/Time</label>
          <input type="datetime-local" v-model="form.postedAt" />
        </div>
        <div class="form-group">
          <label>Notes</label>
          <textarea v-model="form.notes" placeholder="Internal notes..."></textarea>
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
const config = useRuntimeConfig()
const apiBase = config.public.apiBase

const posts = ref<any[]>([])
const customers = ref<any[]>([])
const showModal = ref(false)
const editing = ref<any>(null)
const message = ref<{ type: string; text: string } | null>(null)

const platforms = ['facebook','instagram','twitter','linkedin','tiktok']
const statuses = ['draft','scheduled','posted','cancelled']

const filterCustomerId = ref('')
const filterStatus = ref('')
const filterPlatform = ref('')

const form = ref({ customerId: '', platform: 'facebook', content: '', status: 'draft', scheduledAt: '', postedAt: '', notes: '' })

async function load() {
  const params = new URLSearchParams()
  if (filterCustomerId.value) params.set('customerId', filterCustomerId.value)
  if (filterStatus.value) params.set('status', filterStatus.value)
  if (filterPlatform.value) params.set('platform', filterPlatform.value)
  const qs = params.toString() ? '?' + params.toString() : ''
  posts.value = await get<any[]>('/posts' + qs)
}

onMounted(async () => {
  customers.value = await get<any[]>('/customers')
  await load()
})

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleString()
}

function openCreate() {
  editing.value = null
  form.value = { customerId: filterCustomerId.value, platform: 'facebook', content: '', status: 'draft', scheduledAt: '', postedAt: '', notes: '' }
  showModal.value = true
}

function openEdit(p: any) {
  editing.value = p
  form.value = {
    customerId: p.customerId,
    platform: p.platform,
    content: p.content,
    status: p.status,
    scheduledAt: p.scheduledAt ? new Date(p.scheduledAt).toISOString().slice(0,16) : '',
    postedAt: p.postedAt ? new Date(p.postedAt).toISOString().slice(0,16) : '',
    notes: p.notes || '',
  }
  showModal.value = true
}

async function save() {
  try {
    const body: any = { ...form.value }
    if (!body.scheduledAt) delete body.scheduledAt
    if (!body.postedAt) delete body.postedAt
    if (!body.notes) delete body.notes
    if (editing.value) await patch(`/posts/${editing.value.id}`, body)
    else await post('/posts', body)
    showModal.value = false
    await load()
    message.value = { type: 'success', text: editing.value ? 'Post updated.' : 'Post created.' }
    setTimeout(() => message.value = null, 3000)
  } catch { message.value = { type: 'danger', text: 'Failed to save post.' } }
}

async function updateStatus(p: any, newStatus: string) {
  try {
    await patch(`/posts/${p.id}`, { status: newStatus })
    await load()
  } catch { message.value = { type: 'danger', text: 'Failed to update status.' } }
}

async function deletePost(p: any) {
  if (!confirm('Delete this post?')) return
  try {
    await del(`/posts/${p.id}`)
    await load()
    message.value = { type: 'success', text: 'Post deleted.' }
    setTimeout(() => message.value = null, 3000)
  } catch { message.value = { type: 'danger', text: 'Failed to delete post.' } }
}
</script>
