import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Box, Button, Typography, Alert, CircularProgress } from '@mui/material'
import CustomInput from '../../components/forms/CustomInput'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../utils/api'

function SignInPage() {
  const navigate = useNavigate()
  const location = useLocation();
  const auth = useAuth();
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })

  const from = location.state?.from?.pathname || '/';

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
   
    try {
      const { data } = await api.post('/auth/login', {
        username: formData.username,
        password: formData.password
      });

      if (data.success) {
        auth.login(data.data.token, data.data.user);
        navigate(from, { replace: true });
      } else {
        throw new Error(data.error || 'Login failed');
      }

    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Credenciais inválidas.');
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Entrar
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        Acesse sua conta
      </Typography>
      
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <CustomInput
          label="Usuário"
          name="username"
          type="text"
          value={formData.username}
          onChange={handleChange}
          required
          autoFocus
        />
        <CustomInput
          label="Senha"
          name="password"
          type="password"
          value={formData.password}
          onChange={handleChange}
          required
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={loading}
          sx={{ mt: 2 }}
        >
          {loading ? <CircularProgress size={26} color="inherit" /> : 'Entrar'}
        </Button>
      </Box>
    </Box>
  )
}

export default SignInPage