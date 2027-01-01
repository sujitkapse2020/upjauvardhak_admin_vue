<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { logo } from '@/assets/brand/logo'
import { eye } from '@/assets/icons/eye'
import { API_BASE_URL } from '@/config/api'

const router = useRouter()

const form = reactive({
  identifier: '',
  password: '',
})

const errors = reactive({
  identifier: '',
  password: '',
  general: '',
})

const showPassword = ref(false)
const loading = ref(false)

const getDeviceName = () => {
  const ua = navigator.userAgent
  let browser = 'Browser'
  if (ua.includes('Edg/')) browser = 'Edge'
  else if (ua.includes('OPR/') || ua.includes('Opera')) browser = 'Opera'
  else if (ua.includes('Chrome/')) browser = 'Chrome'
  else if (ua.includes('Firefox/')) browser = 'Firefox'
  else if (ua.includes('Safari/')) browser = 'Safari'

  let os = 'Unknown OS'
  if (ua.includes('Windows')) os = 'Windows'
  else if (ua.includes('Mac OS X') || ua.includes('Macintosh')) os = 'macOS'
  else if (ua.includes('Android')) os = 'Android'
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS'
  else if (ua.includes('Linux')) os = 'Linux'

  return `${browser} on ${os}`
}

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const isPhone = (value) => /^\+?[0-9]{10,15}$/.test(value)

const validate = () => {
  errors.identifier = ''
  errors.password = ''
  errors.general = ''

  const identifier = form.identifier.trim()
  const password = form.password

  if (!identifier) {
    errors.identifier = 'Email or phone is required.'
  } else if (!isEmail(identifier) && !isPhone(identifier)) {
    errors.identifier = 'Enter a valid email address or phone number.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
  }

  return !errors.identifier && !errors.password
}

const handleSubmit = async () => {
  if (!validate()) return

  loading.value = true
  errors.general = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: form.identifier.trim(),
        password: form.password,
        device_name: getDeviceName(),
      }),
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      const message =
        data?.message ||
        data?.error ||
        (data?.errors && Object.values(data.errors).flat().join(' ')) ||
        'Login failed. Please check your credentials.'
      errors.general = message
      return
    }

    const token = data?.token || data?.data?.token || data?.access_token
    if (token) {
      localStorage.setItem('admin_token', token)
    }
    if (data?.user || data?.data?.user) {
      localStorage.setItem('admin_user', JSON.stringify(data.user || data.data.user))
    }

    await router.push('/admin/dashboard')
  } catch {
    errors.general = 'Unable to connect to the server. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="bg-body-tertiary min-vh-100 d-flex flex-row align-items-center">
    <CContainer>
      <CRow class="justify-content-center">
        <CCol :md="8" :lg="6" :xl="5">
          <div class="d-flex flex-column gap-4">
            <div class="text-center">
              <CIcon :icon="logo" :height="48" />
            </div>
            <CCard class="p-4">
              <CCardBody class="d-flex flex-column gap-4">
                <div class="text-center">
                  <h2 class="h5 mb-1">Admin Login</h2>
                  <p class="text-body-secondary mb-0">Sign in with your email or phone</p>
                </div>
                <CAlert v-if="errors.general" color="danger" class="mb-0">
                  {{ errors.general }}
                </CAlert>
                <CForm class="row gy-3" novalidate @submit.prevent="handleSubmit">
                  <CCol :xs="12">
                    <CFormLabel for="identifier">Email or phone</CFormLabel>
                    <CFormInput
                      id="identifier"
                      v-model="form.identifier"
                      type="text"
                      placeholder="Email or phone number"
                      autocomplete="username"
                      :invalid="!!errors.identifier"
                      :disabled="loading"
                    />
                    <CFormFeedback invalid>{{ errors.identifier }}</CFormFeedback>
                  </CCol>
                  <CCol :xs="12">
                    <CFormLabel for="password">Password</CFormLabel>
                    <CInputGroup>
                      <CFormInput
                        id="password"
                        v-model="form.password"
                        :type="showPassword ? 'text' : 'password'"
                        placeholder="Your password"
                        autocomplete="current-password"
                        :invalid="!!errors.password"
                        :disabled="loading"
                      />
                      <CInputGroupText>
                        <CTooltip :content="showPassword ? 'Hide password' : 'Show password'">
                          <template #toggler="{ id, on }">
                            <CButton
                              type="button"
                              color="link"
                              class="p-0 link-secondary"
                              :aria-label="showPassword ? 'Hide password' : 'Show password'"
                              :aria-describedby="id"
                              :disabled="loading"
                              v-on="on"
                              @click="showPassword = !showPassword"
                            >
                              <CIcon :icon="eye" size="sm" />
                            </CButton>
                          </template>
                        </CTooltip>
                      </CInputGroupText>
                      <CFormFeedback invalid>{{ errors.password }}</CFormFeedback>
                    </CInputGroup>
                  </CCol>
                  <CCol :xs="12">
                    <CButton color="primary" type="submit" class="w-100" :disabled="loading">
                      {{ loading ? 'Signing in...' : 'Sign in' }}
                    </CButton>
                  </CCol>
                </CForm>
              </CCardBody>
            </CCard>
          </div>
        </CCol>
      </CRow>
    </CContainer>
  </div>
</template>
