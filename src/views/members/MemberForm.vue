<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'

const router = useRouter()
const route = useRoute()

const userId = ref(String(route.params.id || ''))
const userName = ref('')

const form = reactive({
  sponsor_code: '',
  date_of_birth: '',
  gender: '',
})

const errors = reactive({
  sponsor_code: '',
  date_of_birth: '',
  gender: '',
  general: '',
})

const loading = ref(false)
const successMessage = ref('')

const loadUser = () => {
  try {
    const stored = localStorage.getItem('admin_users')
    const users = stored ? JSON.parse(stored) : []
    const user = users.find((u) => String(u.id) === String(userId.value))
    if (user) {
      userName.value = [user.first_name, user.last_name].filter(Boolean).join(' ')
    }
  } catch {
    userName.value = ''
  }
}

const clearErrors = () => {
  errors.sponsor_code = ''
  errors.date_of_birth = ''
  errors.gender = ''
  errors.general = ''
  successMessage.value = ''
}

const validate = () => {
  clearErrors()

  if (!form.date_of_birth) {
    errors.date_of_birth = 'Date of birth is required.'
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date_of_birth)) {
    errors.date_of_birth = 'Enter a valid date of birth.'
  } else if (new Date(form.date_of_birth) > new Date()) {
    errors.date_of_birth = 'Date of birth cannot be in the future.'
  }

  if (!form.gender) {
    errors.gender = 'Gender is required.'
  } else if (!['male', 'female', 'other'].includes(form.gender)) {
    errors.gender = 'Select a valid gender.'
  }

  return !errors.date_of_birth && !errors.gender
}

const handleSubmit = async () => {
  if (!validate()) return

  loading.value = true
  errors.general = ''
  successMessage.value = ''

  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/member`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        user_id: String(userId.value),
        sponsor_code: form.sponsor_code.trim(),
        date_of_birth: form.date_of_birth,
        gender: form.gender,
      }),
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
        data?.message || data?.error || 'Unable to register member. Please check the form.'
      return
    }

    successMessage.value = 'Member registered successfully.'
    setTimeout(() => router.push('/users'), 800)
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
          <div>
            <strong>Member Registration</strong>
            <div v-if="userName" class="small text-body-secondary">User: {{ userName }} </div>
          </div>
          <CButton color="secondary" variant="outline" size="sm" @click="router.push('/users')">
            Back
          </CButton>
        </CCardHeader>
        <CCardBody>
          <CAlert v-if="errors.general" color="danger">{{ errors.general }}</CAlert>
          <CAlert v-if="successMessage" color="success">{{ successMessage }}</CAlert>
          <CForm class="row g-3" novalidate @submit.prevent="handleSubmit">
            <input type="hidden" name="user_id" :value="userId" />

            <CCol :md="6">
              <CFormLabel for="sponsorCode">Sponsor code</CFormLabel>
              <CFormInput
                id="sponsorCode"
                v-model="form.sponsor_code"
                type="text"
                placeholder="Sponsor code (optional)"
                :invalid="!!errors.sponsor_code"
                :disabled="loading"
              />
              <CFormFeedback invalid>{{ errors.sponsor_code }}</CFormFeedback>
            </CCol>

            <CCol :md="6">
              <CFormLabel for="dateOfBirth">Date of birth <span class="text-danger">*</span></CFormLabel>
              <CFormInput
                id="dateOfBirth"
                v-model="form.date_of_birth"
                type="date"
                :invalid="!!errors.date_of_birth"
                :disabled="loading"
                required
              />
              <CFormFeedback invalid>{{ errors.date_of_birth }}</CFormFeedback>
            </CCol>

            <CCol :md="6">
              <CFormLabel for="gender">Gender <span class="text-danger">*</span></CFormLabel>
              <CFormSelect
                id="gender"
                v-model="form.gender"
                :invalid="!!errors.gender"
                :disabled="loading"
                required
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </CFormSelect>
              <CFormFeedback invalid>{{ errors.gender }}</CFormFeedback>
            </CCol>

            <CCol :xs="12" class="d-flex gap-2">
              <CButton color="primary" type="submit" :disabled="loading">
                {{ loading ? 'Saving...' : 'Register member' }}
              </CButton>
              <CButton
                color="secondary"
                variant="outline"
                type="button"
                :disabled="loading"
                @click="router.push('/users')"
              >
                Cancel
              </CButton>
            </CCol>
          </CForm>
        </CCardBody>
      </CCard>
    </CCol>
  </CRow>
</template>
