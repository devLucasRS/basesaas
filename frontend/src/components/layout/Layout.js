import React, { useState, useEffect } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Chip,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider
} from '@mui/material';
import {
  Menu as MenuIcon,
  AccountCircle,
  Logout,
  Dashboard as DashboardIcon,
  Business,
  People,
  AdminPanelSettings,
  Settings as SettingsIcon,
  Security as SecurityIcon,
  ExpandLess,
  ExpandMore
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import ChangePasswordModal from '../auth/ChangePasswordModal';

const Layout = ({ children }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(true); // Começar aberta
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const { user, logout, isSuperAdmin, isManagerOrAdmin, isFirstLogin } = useAuth();
  const navigate = useNavigate();

  // Show change password modal on first login
  useEffect(() => {
    if (isFirstLogin && user) {
      setShowChangePasswordModal(true);
    }
  }, [isFirstLogin, user]);

  // Control drawer state based on screen size
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 600) {
        setDrawerOpen(true); // Always open on desktop
      } else {
        setDrawerOpen(false); // Closed on mobile
      }
    };

    // Set initial state
    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    handleClose();
  };

  const handleDrawerToggle = () => {
    // Only allow manual toggle on mobile (xs screens)
    if (window.innerWidth < 600) {
      setDrawerOpen(!drawerOpen);
    }
  };

  const handleChangePasswordSuccess = () => {
    setShowChangePasswordModal(false);
  };

  const handleCloseChangePasswordModal = () => {
    // Don't allow closing if it's first login
    if (!isFirstLogin) {
      setShowChangePasswordModal(false);
    }
  };

  const getRoleColor = (role) => {
    const roleColors = {
      super_admin: 'error',
      admin: 'warning',
      manager: 'info',
      user: 'default'
    };
    return roleColors[role] || 'default';
  };

  const getRoleLabel = (role) => {
    const roleLabels = {
      super_admin: 'Super Admin',
      admin: 'Admin',
      manager: 'Manager',
      user: 'User'
    };
    return roleLabels[role] || role;
  };

  // Debug user role and permissions
  console.log('Layout - user:', user);
  console.log('Layout - isSuperAdmin():', isSuperAdmin());
  console.log('Layout - isManagerOrAdmin():', isManagerOrAdmin());
  console.log('Layout - user?.role:', user?.role);

  const drawerItems = [
    {
      text: 'Dashboard',
      icon: <DashboardIcon />,
      path: '/dashboard'
    },
    ...(isManagerOrAdmin() ? [{
      text: 'Usuários',
      icon: <People />,
      path: '/users'
    }] : []),
    ...(isSuperAdmin() ? [{
      text: 'Tenants',
      icon: <Business />,
      path: '/tenants'
    }] : []),
    {
      text: 'Configurações',
      icon: <SettingsIcon />,
      isDropdown: true,
      expanded: settingsExpanded,
      onToggle: () => setSettingsExpanded(!settingsExpanded),
      children: [
        ...(isSuperAdmin() || isManagerOrAdmin() ? [{
          text: 'Permissões',
          icon: <SecurityIcon />,
          path: '/permissions'
        }] : [])
      ]
    }
  ];

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar 
        position="fixed" 
        sx={{ 
          zIndex: (theme) => theme.zIndex.drawer + 1
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { xs: 'block', sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            SaaS Platform
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Chip
              label={getRoleLabel(user?.role)}
              color={getRoleColor(user?.role)}
              size="small"
              variant="outlined"
              sx={{ color: 'white', borderColor: 'white' }}
            />
            
            <IconButton
              size="large"
              aria-label="account of current user"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleMenu}
              color="inherit"
            >
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main' }}>
                {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
              </Avatar>
            </IconButton>
            
            <Menu
              id="menu-appbar"
              anchorEl={anchorEl}
              anchorOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              open={Boolean(anchorEl)}
              onClose={handleClose}
            >
              <MenuItem disabled>
                <Box>
                  <Typography variant="subtitle2">
                    {user?.firstName} {user?.lastName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {user?.email}
                  </Typography>
                </Box>
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <Logout fontSize="small" />
                </ListItemIcon>
                Logout
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="persistent"
        open={drawerOpen}
        onClose={handleDrawerToggle}
        sx={{
          width: 240,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: 240,
            boxSizing: 'border-box',
            zIndex: (theme) => theme.zIndex.appBar + 1,
          },
          display: { xs: 'block', sm: 'block' },
        }}
      >
        <Toolbar />
        <Box sx={{ overflow: 'auto' }}>
          <List>
            {drawerItems.map((item) => (
              <React.Fragment key={item.text}>
                <ListItem
                  button
                  onClick={() => {
                    if (item.isDropdown) {
                      item.onToggle();
                    } else {
                      navigate(item.path);
                      // Only close drawer on mobile
                      if (window.innerWidth < 600) {
                        setDrawerOpen(false);
                      }
                    }
                  }}
                >
                  <ListItemIcon>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.text} />
                  {item.isDropdown && (item.expanded ? <ExpandLess /> : <ExpandMore />)}
                </ListItem>
                
                {item.isDropdown && item.expanded && item.children && (
                  <List sx={{ pl: 2 }}>
                    {item.children.map((child) => (
                      <ListItem
                        button
                        key={child.text}
                        onClick={() => {
                          navigate(child.path);
                          // Only close drawer on mobile
                          if (window.innerWidth < 600) {
                            setDrawerOpen(false);
                          }
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 40 }}>{child.icon}</ListItemIcon>
                        <ListItemText primary={child.text} />
                      </ListItem>
                    ))}
                  </List>
                )}
              </React.Fragment>
            ))}
          </List>
        </Box>
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: '100%',
          ml: { sm: '8px' } // 40% mais próximo da sidebar
        }}
      >
        <Toolbar />
        {children}
      </Box>

      {/* Change Password Modal */}
      <ChangePasswordModal
        open={showChangePasswordModal}
        onClose={handleCloseChangePasswordModal}
        onSuccess={handleChangePasswordSuccess}
      />
    </Box>
  );
};

export default Layout;
