import React, { useState } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Link,
  CircularProgress,
  Grid
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../../contexts/NotificationContext';

const Register = () => {
  const [formData, setFormData] = useState({
    tenantName: '',
    adminEmail: '',
    adminPassword: '',
    adminConfirmPassword: '',
    adminFirstName: '',
    adminLastName: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { register } = useAuth();
  const { showSuccess, showError } = useNotification();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const validateForm = () => {
    if (!formData.tenantName || !formData.adminEmail || !formData.adminPassword || 
        !formData.adminFirstName || !formData.adminLastName) {
      setError('Todos os campos são obrigatórios');
      return false;
    }

    if (formData.adminPassword !== formData.adminConfirmPassword) {
      setError('As senhas não coincidem');
      return false;
    }

    if (formData.adminPassword.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.adminEmail)) {
      setError('Email inválido');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const result = await register(
        formData.tenantName,
        formData.adminEmail,
        formData.adminPassword,
        formData.adminFirstName,
        formData.adminLastName
      );
      
      if (result.success) {
        showSuccess('Conta criada com sucesso!');
        navigate('/dashboard');
      } else {
        setError(result.error);
        showError(result.error);
      }
    } catch (err) {
      setError('Erro inesperado. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="md">
      <Box
        sx={{
          marginTop: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
          <Typography component="h1" variant="h4" align="center" gutterBottom>
            Criar Conta
          </Typography>
          
          <Typography variant="body2" align="center" color="text.secondary" sx={{ mb: 3 }}>
            Crie uma nova empresa e configure o usuário administrador
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
            <Typography variant="h6" gutterBottom sx={{ mt: 2, mb: 1 }}>
              Informações da Empresa
            </Typography>
            
            <TextField
              margin="normal"
              required
              fullWidth
              id="tenantName"
              label="Nome da Empresa"
              name="tenantName"
              autoComplete="organization"
              autoFocus
              value={formData.tenantName}
              onChange={handleChange}
              disabled={loading}
            />

            <Typography variant="h6" gutterBottom sx={{ mt: 3, mb: 1 }}>
              Informações do Administrador
            </Typography>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="adminFirstName"
                  label="Nome"
                  name="adminFirstName"
                  autoComplete="given-name"
                  value={formData.adminFirstName}
                  onChange={handleChange}
                  disabled={loading}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="adminLastName"
                  label="Sobrenome"
                  name="adminLastName"
                  autoComplete="family-name"
                  value={formData.adminLastName}
                  onChange={handleChange}
                  disabled={loading}
                />
              </Grid>
            </Grid>

            <TextField
              margin="normal"
              required
              fullWidth
              id="adminEmail"
              label="Email do Administrador"
              name="adminEmail"
              autoComplete="email"
              type="email"
              value={formData.adminEmail}
              onChange={handleChange}
              disabled={loading}
            />

            <TextField
              margin="normal"
              required
              fullWidth
              name="adminPassword"
              label="Senha"
              type="password"
              id="adminPassword"
              autoComplete="new-password"
              value={formData.adminPassword}
              onChange={handleChange}
              disabled={loading}
              helperText="Mínimo 6 caracteres"
            />

            <TextField
              margin="normal"
              required
              fullWidth
              name="adminConfirmPassword"
              label="Confirmar Senha"
              type="password"
              id="adminConfirmPassword"
              autoComplete="new-password"
              value={formData.adminConfirmPassword}
              onChange={handleChange}
              disabled={loading}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Criar Conta'}
            </Button>
            
            <Box textAlign="center">
              <Typography variant="body2">
                Já tem uma conta?{' '}
                <Link
                  component="button"
                  type="button"
                  variant="body2"
                  onClick={() => navigate('/login')}
                  sx={{ textDecoration: 'none' }}
                >
                  Fazer login
                </Link>
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Register;
