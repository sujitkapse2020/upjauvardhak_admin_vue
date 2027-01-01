<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'

const router = useRouter()
const route = useRoute()

const isEdit = computed(() => !!route.params.id)

const form = reactive({
  name: '',
  price: '',
  duration: '',
  description: '',
  effective_from: '',
  effective_until: '',
})

const errors = reactive({
  name: '',
  price: '',
  duration: '',
  description: '',
  effective_from: '',
  effective_until: '',
  general: '',
})

const loading = ref(false)
const loadingPackage = ref(false)
const successMessage = ref('')

const clearErrors = () => {
  errors.name = ''
  errors.price = ''
  errors.duration = ''
  errors.description = ''
  errors.effective_from = ''
  errors.effective_until = ''
  errors.general = ''
  successMessage.value = ''
}

const isValidDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value).getTime())
const toDateInput = (value) => {
  if (!value) return ''
  const str = String(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str
  const date = new Date(str)
  if (Number.isNaN(date.getTime())) return str.slice(0, 10)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const validate = () => {
  clearErrors()

  const name = form.name.trim()
  const price = String(form.price).trim()
  const duration = String(form.duration).trim()
  const description = form.description.trim()
  const from = form.effective_from
  const until = form.effective_until

  if (!name) errors.name = 'Package name is required.'
  else if (name.length < 2) errors.name = 'Package name must be at least 2 characters.'

  if (!price) errors.price = 'Price is required.'
  else if (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) <= 0) {
    errors.price = 'Enter a valid price greater than 0.'
  }

  if (duration) {
    if (!/^\d+$/.test(duration) || Number(duration) <= 0) {
      errors.duration = 'Duration must be a positive number of months.'
    }
  }

  if (!description) errors.description = 'Description is required.'
  else if (description.length < 5) errors.description = 'Description must be at least 5 characters.'

  if (!from) errors.effective_from = 'Effective from date is required.'
  else if (!isValidDate(from)) errors.effective_from = 'Enter a valid effective from date.'

  if (!until) errors.effective_until = 'Effective until date is required.'
  else if (!isValidDate(until)) errors.effective_until = 'Enter a valid effective until date.'

  if (!errors.effective_from && !errors.effective_until && new Date(until) < new Date(from)) {
    errors.effective_until = 'Effective until must be on or after effective from.'
  }

  return !Object.values(errors).some(Boolean)
}

const normalizePackage = (payload) => {
  if (!payload) return null
  if (payload.data && !Array.isArray(payload.data)) return payload.data
  if (payload.package && !Array.isArray(payload.package)) return payload.package
  if (Array.isArray(payload.data)) return payload.data[0] || null
  if (payload.id || payload.name || payload.package_name) return payload
  return null
}

const loadPackage = async () => {
  if (!isEdit.value) return
  loadingPackage.value = true
  errors.general = ''
  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/membership/packages/${route.params.id}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      errors.general = data?.message || data?.error || 'Unable to load package.'
      return
    }
    const pkg = normalizePackage(data)
    if (!pkg) {
      errors.general = 'Package not found.'
      return
    }
    form.name = pkg.name ?? pkg.package_name ?? ''
    form.price = pkg.price ?? pkg.amount ?? pkg.package_price ?? ''
    form.duration = pkg.duration ?? pkg.duration_months ?? pkg.validity ?? ''
    form.description = pkg.description ?? ''
    form.effective_from = toDateInput(pkg.effective_from)
    form.effective_until = toDateInput(pkg.effective_until)
  } catch {
    errors.general = 'Unable to connect to the server. Please try again.'
  } finally {
    loadingPackage.value = false
  }
}

const handleSubmit = async () => {
  if (!validate()) return

  loading.value = true
  errors.general = ''
  successMessage.value = ''

  const token = localStorage.getItem('admin_token')
  const payload = {
    name: form.name.trim(),
    price: String(form.price).trim(),
    description: form.description.trim(),
    effective_from: form.effective_from,
    effective_until: form.effective_until,
  }
  if (String(form.duration).trim()) payload.duration = String(form.duration).trim()

  const url = isEdit.value
    ? `${API_BASE_URL}/api/v1/membership/packages/${route.params.id}`
    : `${API_BASE_URL}/api/v1/membership/packages`

  try {
    const response = await fetch(url, {
      method: isEdit.value ? 'PATCH' : 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      if (data?.errors && typeof data.errors === 'object') {
        Object.entries(data.errors).forEach(([key, value]) => {
          if (key in errors) {
            errors[key] = Array.isArray(value) ? value.join(' ') : String(value)
          }
        })
      }
      errors.general =
        data?.message || data?.error || 'Unable to save package. Please check the form.'
      return
    }

    successMessage.value = isEdit.value ? 'Package updated successfully.' : 'Package created successfully.'
    setTimeout(() => router.push('/packages'), 700)
  } catch {
    errors.general = 'Unable to connect to the server. Please try again.'
  } finally {
    loading.value = false
  }
}

onMounted(loadPackage)
</script>

<template>
  <CRow>
    <CCol :xs="12" :lg="8">
      <CCard class="mb-4">
        <CCardHeader class="d-flex justify-content-between align-items-center">
          <strong>{{ isEdit ? 'Edit Package' : 'Add Package' }}</strong>
          <CButton color="secondary" variant="outline" size="sm" @click="router.push('/packages')">
            Back
          </CButton>
        </CCardHeader>
        <CCardBody>
          <CAlert v-if="errors.general" color="danger">{{ errors.general }}</CAlert>
          <CAlert v-if="successMessage" color="success">{{ successMessage }}</CAlert>
          <div v-if="loadingPackage" class="text-body-secondary py-3">Loading package...</div>
          <CForm v-else class="row g-3" novalidate @submit.prevent="handleSubmit">
            <CCol :md="6">
              <CFormLabel for="packageName">Package name <span class="text-danger">*</span></CFormLabel>
              <CFormInput
                id="packageName"
                v-model="form.name"
                type="text"
                placeholder="Package name"
                :invalid="!!errors.name"
                :disabled="loading"
                required
              />
              <CFormFeedback invalid>{{ errors.name }}</CFormFeedback>
            </CCol>

            <CCol :md="6">
              <CFormLabel for="packagePrice">Price <span class="text-danger">*</span></CFormLabel>
              <CFormInput
                id="packagePrice"
                v-model="form.price"
                type="number"
                min="0"
                step="0.01"
                placeholder="Price"
                :invalid="!!errors.price"
                :disabled="loading"
                required
              />
              <CFormFeedback invalid>{{ errors.price }}</CFormFeedback>
            </CCol>

            <CCol :md="6">
              <CFormLabel for="packageDuration">Duration (months)</CFormLabel>
              <CFormInput
                id="packageDuration"
                v-model="form.duration"
                type="number"
                min="1"
                step="1"
                placeholder="Duration in months"
                :invalid="!!errors.duration"
                :disabled="loading"
              />
              <CFormFeedback invalid>{{ errors.duration }}</CFormFeedback>
            </CCol>

            <CCol :md="6">
              <CFormLabel for="effectiveFrom">Effective from <span class="text-danger">*</span></CFormLabel>
              <CFormInput
                id="effectiveFrom"
                v-model="form.effective_from"
                type="date"
                :invalid="!!errors.effective_from"
                :disabled="loading"
                required
              />
              <CFormFeedback invalid>{{ errors.effective_from }}</CFormFeedback>
            </CCol>

            <CCol :md="6">
              <CFormLabel for="effectiveUntil">Effective until <span class="text-danger">*</span></CFormLabel>
              <CFormInput
                id="effectiveUntil"
                v-model="form.effective_until"
                type="date"
                :invalid="!!errors.effective_until"
                :disabled="loading"
                required
              />
              <CFormFeedback invalid>{{ errors.effective_until }}</CFormFeedback>
            </CCol>

            <CCol :xs="12">
              <CFormLabel for="packageDescription">Description <span class="text-danger">*</span></CFormLabel>
              <CFormTextarea
                id="packageDescription"
                v-model="form.description"
                rows="4"
                placeholder="Package description"
                :invalid="!!errors.description"
                :disabled="loading"
                required
              />
              <CFormFeedback invalid>{{ errors.description }}</CFormFeedback>
            </CCol>

            <CCol :xs="12" class="d-flex gap-2">
              <CButton color="primary" type="submit" :disabled="loading">
                {{ loading ? 'Saving...' : isEdit ? 'Update package' : 'Save package' }}
              </CButton>
              <CButton color="secondary" variant="outline" type="button" :disabled="loading" @click="router.push('/packages')">
                Cancel
              </CButton>
            </CCol>
          </CForm>
        </CCardBody>
      </CCard>
    </CCol>
  </CRow>
</template>
