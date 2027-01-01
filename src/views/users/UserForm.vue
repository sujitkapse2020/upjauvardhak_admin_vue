<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'

const router = useRouter()
const route = useRoute()

const isEdit = computed(() => !!route.params.id)

const form = reactive({
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  password: '',
  password_confirmation: '',
})

const errors = reactive({
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  password: '',
  password_confirmation: '',
  general: '',
})

const loading = ref(false)
const successMessage = ref('')

const clearErrors = () => {
  errors.first_name = ''
  errors.last_name = ''
  errors.email = ''
  errors.phone = ''
  errors.password = ''
  errors.password_confirmation = ''
  errors.general = ''
  successMessage.value = ''
}

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const isPhone = (value) => /^\+?[0-9]{10,15}$/.test(value)

const validate = () => {
  clearErrors()
  const firstName = form.first_name.trim()
  const lastName = form.last_name.trim()
  const email = form.email.trim()
  const phone = form.phone.trim()
  const password = form.password
  const confirm = form.password_confirmation

  if (!firstName) errors.first_name = 'First name is required.'
  else if (firstName.length < 2) errors.first_name = 'First name must be at least 2 characters.'

  if (!lastName) errors.last_name = 'Last name is required.'
  else if (lastName.length < 2) errors.last_name = 'Last name must be at least 2 characters.'

  if (!email) errors.email = 'Email is required.'
  else if (!isEmail(email)) errors.email = 'Enter a valid email address.'

  if (!phone) errors.phone = 'Phone number is required.'
  else if (!isPhone(phone)) errors.phone = 'Enter a valid phone number (10-15 digits).'

  if (!isEdit.value || password || confirm) {
    if (!password) errors.password = 'Password is required.'
    else if (password.length < 6) errors.password = 'Password must be at least 6 characters.'

    if (!confirm) errors.password_confirmation = 'Confirm password is required.'
    else if (password !== confirm) errors.password_confirmation = 'Passwords do not match.'
  }

  return !Object.values(errors).some(Boolean)
}

const readUsers = () => {
  try {
    const stored = localStorage.getItem('admin_users')
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

const writeUsers = (users) => {
  localStorage.setItem('admin_users', JSON.stringify(users))
}

const loadUser = () => {
  if (!isEdit.value) return
  const user = readUsers().find((u) => String(u.id) === String(route.params.id))
  if (!user) {
    errors.general = 'User not found.'
    return
  }
  form.first_name = user.first_name || ''
  form.last_name = user.last_name || ''
  form.email = user.email || ''
  form.phone = user.phone || ''
}

const handleSubmit = async () => {
  if (!validate()) return

  loading.value = true
  errors.general = ''
  successMessage.value = ''

  const payload = {
    first_name: form.first_name.trim(),
    last_name: form.last_name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    password: form.password,
    password_confirmation: form.password_confirmation,
  }

  try {
    if (!isEdit.value) {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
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
          data?.message ||
          data?.error ||
          (!Object.values(errors).some((v) => v && v !== errors.general)
            ? 'Unable to save user. Please check the form.'
            : '')
        return
      }

      const created = data?.user || data?.data?.user || data?.data || {}
      const users = readUsers()
      users.unshift({
        id: created.id || Date.now(),
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        phone: payload.phone,
      })
      writeUsers(users)
      successMessage.value = 'User created successfully.'
      setTimeout(() => router.push('/users'), 600)
      return
    }

    const users = readUsers()
    const index = users.findIndex((u) => String(u.id) === String(route.params.id))
    if (index === -1) {
      errors.general = 'User not found.'
      return
    }
    users[index] = {
      ...users[index],
      first_name: payload.first_name,
      last_name: payload.last_name,
      email: payload.email,
      phone: payload.phone,
    }
    writeUsers(users)
    successMessage.value = 'User updated successfully.'
    setTimeout(() => router.push('/users'), 600)
  } catch {
    errors.general = 'Unable to connect to the server. Please try again.'
  } finally {
    loading.value = false
  }
}

onMounted(loadUser)
</script>

<template>
  <CRow>
    <CCol :xs="12" :lg="8">
      <CCard class="mb-4">
        <CCardHeader class="d-flex justify-content-between align-items-center">
          <strong>{{ isEdit ? 'Edit User' : 'Add User' }}</strong>
          <CButton color="secondary" variant="outline" size="sm" @click="router.push('/users')">
            Back
          </CButton>
        </CCardHeader>
        <CCardBody>
          <CAlert v-if="errors.general" color="danger">{{ errors.general }}</CAlert>
          <CAlert v-if="successMessage" color="success">{{ successMessage }}</CAlert>
          <CForm class="row g-3" novalidate @submit.prevent="handleSubmit">
            <CCol :md="6">
              <CFormLabel for="firstName">First name</CFormLabel>
              <CFormInput
                id="firstName"
                v-model="form.first_name"
                type="text"
                placeholder="First name"
                :invalid="!!errors.first_name"
                :disabled="loading"
              />
              <CFormFeedback invalid>{{ errors.first_name }}</CFormFeedback>
            </CCol>
            <CCol :md="6">
              <CFormLabel for="lastName">Last name</CFormLabel>
              <CFormInput
                id="lastName"
                v-model="form.last_name"
                type="text"
                placeholder="Last name"
                :invalid="!!errors.last_name"
                :disabled="loading"
              />
              <CFormFeedback invalid>{{ errors.last_name }}</CFormFeedback>
            </CCol>
            <CCol :md="6">
              <CFormLabel for="email">Email</CFormLabel>
              <CFormInput
                id="email"
                v-model="form.email"
                type="email"
                placeholder="name@example.com"
                autocomplete="email"
                :invalid="!!errors.email"
                :disabled="loading"
              />
              <CFormFeedback invalid>{{ errors.email }}</CFormFeedback>
            </CCol>
            <CCol :md="6">
              <CFormLabel for="phone">Phone</CFormLabel>
              <CFormInput
                id="phone"
                v-model="form.phone"
                type="tel"
                placeholder="Phone number"
                autocomplete="tel"
                :invalid="!!errors.phone"
                :disabled="loading"
              />
              <CFormFeedback invalid>{{ errors.phone }}</CFormFeedback>
            </CCol>
            <CCol :md="6">
              <CFormLabel for="password">
                Password
                <span v-if="isEdit" class="text-body-secondary fw-normal">(leave blank to keep)</span>
              </CFormLabel>
              <CFormInput
                id="password"
                v-model="form.password"
                type="password"
                placeholder="Password"
                autocomplete="new-password"
                :invalid="!!errors.password"
                :disabled="loading"
              />
              <CFormFeedback invalid>{{ errors.password }}</CFormFeedback>
            </CCol>
            <CCol :md="6">
              <CFormLabel for="passwordConfirmation">Confirm password</CFormLabel>
              <CFormInput
                id="passwordConfirmation"
                v-model="form.password_confirmation"
                type="password"
                placeholder="Confirm password"
                autocomplete="new-password"
                :invalid="!!errors.password_confirmation"
                :disabled="loading"
              />
              <CFormFeedback invalid>{{ errors.password_confirmation }}</CFormFeedback>
            </CCol>
            <CCol :xs="12" class="d-flex gap-2">
              <CButton color="primary" type="submit" :disabled="loading">
                {{ loading ? 'Saving...' : isEdit ? 'Update user' : 'Save user' }}
              </CButton>
              <CButton color="secondary" variant="outline" type="button" :disabled="loading" @click="router.push('/users')">
                Cancel
              </CButton>
            </CCol>
          </CForm>
        </CCardBody>
      </CCard>
    </CCol>
  </CRow>
</template>
