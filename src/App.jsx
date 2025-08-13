import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, collection, serverTimestamp, getDoc, getDocs, writeBatch } from 'firebase/firestore';

// Lucide-react icons for the theme toggle
const SunIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-sun">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="M4.93 4.93l1.41 1.41" />
    <path d="M17.66 17.66l1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="M4.93 19.07l1.41-1.41" />
    <path d="M17.66 6.34l1.41-1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-moon">
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

const firebaseConfig = {

  apiKey: "AIzaSyDNHxhSKKluRmiyxzHjm4aS0TxbuFT1Auk",

  authDomain: "dashboard-21ec9.firebaseapp.com",

  projectId: "dashboard-21ec9",

  storageBucket: "dashboard-21ec9.firebasestorage.app",

  messagingSenderId: "156482299402",

  appId: "1:156482299402:web:133810fe62d49fc9bca1f3",

  measurementId: "G-37PLFDF01T"

};




// Initialize Firebase App
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const App = () => {
  const [activePage, setActivePage] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  // State for theme management
  const [theme, setTheme] = useState(() => {
    // Check for theme in local storage, default to 'dark'
    if (typeof window !== 'undefined' && localStorage.getItem('theme')) {
      return localStorage.getItem('theme');
    }
    return 'dark';
  });

  useEffect(() => {
    // Apply the theme class to the document element
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    // Save theme preference to local storage
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    // Listen for changes in the authentication state
    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
      if (authUser) {
        // If a user is logged in, set up data listeners
        setupListeners(authUser.uid);
      }
      setLoading(false);
    });

    // Clean up the auth listener on component unmount
    return () => unsubscribe();
  }, []);

  const setupListeners = (currentUserId) => {
    // Listen for changes in products
    const productsRef = collection(db, `artifacts/${appId}/users/${currentUserId}/products`);
    const productsUnsubscribe = onSnapshot(productsRef, (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(productsData);
    }, (e) => console.error("Error fetching products:", e));

    // Listen for changes in sales
    const salesRef = collection(db, `artifacts/${appId}/users/${currentUserId}/sales`);
    const salesUnsubscribe = onSnapshot(salesRef, (snapshot) => {
      const salesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSales(salesData);
    }, (e) => console.error("Error fetching sales:", e));

    // Clean up the listeners when the user logs out or component unmounts
    return () => {
      productsUnsubscribe();
      salesUnsubscribe();
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 dark:bg-white text-white dark:text-gray-900">
        <p>Loading...</p>
      </div>
    );
  }

  // If no user is logged in, show the authentication page
  if (!user) {
    return <AuthPage />;
  }

  // If a user is logged in, show the main dashboard
  return (
    <div className="flex min-h-screen bg-gray-900 text-gray-100 dark:bg-gray-100 dark:text-gray-900">
      <Sidebar activePage={activePage} setActivePage={setActivePage} onLogout={() => signOut(auth)} theme={theme} setTheme={setTheme} />
      <div className="flex-1 p-8 overflow-y-auto">
        <Header activePage={activePage} userEmail={user.email || 'Guest'} />
        {activePage === 'dashboard' && <DashboardPage products={products} sales={sales} />}
        {activePage === 'products' && <ProductsPage products={products} db={db} userId={user.uid} />}
        {activePage === 'sales' && <SalesPage products={products} sales={sales} db={db} userId={user.uid} />}
        {activePage === 'data-management' && <DataManagementPage db={db} userId={user.uid} />}
      </div>
    </div>
  );
};

// Confirmation Modal Component with dynamic buttons
const ConfirmationModal = ({ message, actions, onCancel }) => (
  <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50">
    <div className="bg-gray-800 dark:bg-white p-6 rounded-xl shadow-2xl max-w-sm w-full text-center text-white dark:text-gray-900">
      <p className="text-xl font-semibold mb-6">{message}</p>
      <div className="flex justify-center space-x-4">
        {actions.map((action, index) => (
          <button
            key={index}
            onClick={action.onClick}
            className={`font-semibold py-2 px-5 rounded-lg transition-colors duration-200 ${action.className}`}
          >
            {action.label}
          </button>
        ))}
        {onCancel && (
          <button
            onClick={onCancel}
            className="bg-gray-600 dark:bg-gray-300 hover:bg-gray-700 dark:hover:bg-gray-400 text-white dark:text-gray-900 font-semibold py-2 px-5 rounded-lg transition-colors duration-200"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  </div>
);

// Theme Toggle Component
const ThemeToggle = ({ theme, setTheme }) => {
  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-full text-white dark:text-gray-800 hover:bg-gray-700 dark:hover:bg-gray-200 transition-colors duration-200"
    >
      {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
    </button>
  );
};

// Authentication Page component
const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        setMessage('Account created successfully! You can now log in.');
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const handleAnonymousLogin = async () => {
    try {
      await signInAnonymously(auth);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 p-4">
      <div className="bg-gray-800 dark:bg-white p-8 rounded-xl shadow-2xl max-w-sm w-full">
        <h2 className="text-3xl font-bold text-indigo-400 mb-6 text-center">{isLogin ? 'Login' : 'Sign Up'}</h2>
        <form onSubmit={handleAuth} className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            className="w-full p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
            className="w-full p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md transition-colors duration-200"
          >
            {isLogin ? 'Login' : 'Sign Up'}
          </button>
        </form>
        <p className="mt-4 text-center">
          {isLogin ? "Don't have an account?" : "Already have an account?"}
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-indigo-400 hover:text-indigo-300 font-medium ml-1"
          >
            {isLogin ? 'Sign Up' : 'Login'}
          </button>
        </p>
        {error && <p className="mt-4 text-center text-red-500">{error}</p>}
        {message && <p className="mt-4 text-center text-green-500">{message}</p>}
        
        <div className="mt-6 pt-6 border-t border-gray-700 dark:border-gray-300">
          <button
            onClick={handleAnonymousLogin}
            className="w-full bg-gray-600 dark:bg-gray-300 hover:bg-gray-700 dark:hover:bg-gray-400 text-white dark:text-gray-900 font-semibold py-3 px-6 rounded-lg shadow-md transition-colors duration-200"
          >
            Explore as Guest
          </button>
        </div>
      </div>
    </div>
  );
};

// Sidebar component for navigation
const Sidebar = ({ activePage, setActivePage, onLogout, theme, setTheme }) => {
  const navItems = [
    { name: 'Dashboard', page: 'dashboard' },
    { name: 'Products', page: 'products' },
    { name: 'Sales', page: 'sales' },
    { name: 'Data Management', page: 'data-management' },
  ];

  return (
    <div className="w-64 bg-gray-800 dark:bg-white text-white dark:text-gray-900 p-6 rounded-r-2xl shadow-lg flex flex-col justify-between transition-all duration-300 transform md:translate-x-0 -translate-x-full md:static absolute z-50">
      <div>
        <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold text-indigo-400">$Dashboard</h1>
            <ThemeToggle theme={theme} setTheme={setTheme} />
        </div>
        <nav>
          <ul>
            {navItems.map(item => (
              <li key={item.page} className="mb-2">
                <button
                  onClick={() => setActivePage(item.page)}
                  className={`w-full text-left px-4 py-3 rounded-xl transition-colors duration-200 ${
                    activePage === item.page
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'hover:bg-gray-700 dark:hover:bg-gray-200 text-gray-300 dark:text-gray-700'
                  }`}
                >
                  {item.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mt-8">
        <button onClick={onLogout} className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold transition-colors duration-200">
          Logout
        </button>
      </div>
    </div>
  );
};

// Header component
const Header = ({ activePage, userEmail }) => (
  <div className="mb-8 flex justify-between items-center">
    <h2 className="text-4xl font-extrabold text-white dark:text-gray-900 capitalize">{activePage}</h2>
    <span className="text-sm text-gray-400 dark:text-gray-600">Logged in as: {userEmail}</span>
  </div>
);

// Dashboard Page component
const DashboardPage = ({ products, sales }) => {
  // Helper function to calculate profit for a single sale
  const getSaleProfit = (sale) => {
    const product = products.find(p => p.id === sale.productId);
    if (!product) return 0;
    const sellingPrice = sale.alternativePrice || product.sellingPrice;
    return (sellingPrice - product.costPrice) * sale.quantity;
  };

  const totalSales = sales.reduce((sum, sale) => {
    const product = products.find(p => p.id === sale.productId);
    if (!product) return sum;
    const sellingPrice = sale.alternativePrice || product.sellingPrice;
    return sum + (sellingPrice * sale.quantity);
  }, 0);

  const totalProfit = sales.reduce((sum, sale) => sum + getSaleProfit(sale), 0);

  const totalExpenses = products.reduce((sum, p) => sum + (p.costPrice * p.stockCount), 0);
  
  const netProfit = totalProfit - totalExpenses;
  
  const lowStockProducts = products.filter(p => p.stockCount <= 10);

  return (
    <div>
      {lowStockProducts.length > 0 && (
        <div className="bg-yellow-800 dark:bg-yellow-200 text-yellow-100 dark:text-yellow-900 p-4 rounded-xl shadow-md mb-8">
          <h3 className="font-bold text-lg">⚠️ Low Stock Alert</h3>
          <p>The following products are running low on stock:</p>
          <ul className="list-disc list-inside mt-2">
            {lowStockProducts.map(p => (
              <li key={p.id}>{p.name} (Stock: {p.stockCount})</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card title="Total Sales" value={`$${totalSales.toFixed(2)}`} />
        <Card title="Total Profit" value={`$${totalProfit.toFixed(2)}`} />
        <Card title="Total Inventory Cost" value={`$${totalExpenses.toFixed(2)}`} />
        <Card title="Net Profit (minus inventory cost)" value={`$${netProfit.toFixed(2)}`} />
      </div>

      <div className="bg-gray-800 dark:bg-white p-6 rounded-xl shadow-lg mb-8">
        <h3 className="text-xl font-semibold mb-4 text-indigo-400">Sales Trends (Placeholder)</h3>
        <div className="h-64 flex items-center justify-center text-gray-500">
          Chart will be displayed here...
        </div>
      </div>
    </div>
  );
};

// Card component for displaying key metrics
const Card = ({ title, value }) => (
  <div className="bg-gray-800 dark:bg-white p-6 rounded-xl shadow-lg">
    <h3 className="text-lg font-medium text-gray-400 dark:text-gray-600">{title}</h3>
    <p className="text-3xl font-bold text-white dark:text-gray-900 mt-2">{value}</p>
  </div>
);

// Products Page component
const ProductsPage = ({ products, db, userId }) => {
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState({ name: '', costPrice: '', sellingPrice: '', stockCount: '' });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId) {
      console.error("User not authenticated.");
      return;
    }
    const productsRef = collection(db, `artifacts/${appId}/users/${userId}/products`);
    try {
      if (editingProduct) {
        await setDoc(doc(productsRef, editingProduct.id), {
          ...form,
          costPrice: parseFloat(form.costPrice),
          sellingPrice: parseFloat(form.sellingPrice),
          stockCount: parseInt(form.stockCount, 10)
        });
      } else {
        await addDoc(productsRef, {
          ...form,
          costPrice: parseFloat(form.costPrice),
          sellingPrice: parseFloat(form.sellingPrice),
          stockCount: parseInt(form.stockCount, 10),
          createdAt: serverTimestamp()
        });
      }
      setForm({ name: '', costPrice: '', sellingPrice: '', stockCount: '' });
      setEditingProduct(null);
    } catch (e) {
      console.error("Error adding/editing product:", e);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      stockCount: product.stockCount
    });
  };

  const handleDelete = async (productId) => {
    if (!userId) return;
    try {
      const productRef = doc(db, `artifacts/${appId}/users/${userId}/products`, productId);
      await deleteDoc(productRef);
    } catch (e) {
      console.error("Error deleting product:", e);
    }
  };
  
  return (
    <div>
      <div className="bg-gray-800 dark:bg-white p-6 rounded-xl shadow-lg mb-8">
        <h3 className="text-2xl font-bold text-indigo-400 mb-4">{editingProduct ? 'Edit Product' : 'Add New Product'}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col">
            <label htmlFor="name" className="text-sm font-medium mb-1">Product Name</label>
            <input type="text" id="name" name="name" value={form.name} onChange={handleInputChange} required className="p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col">
              <label htmlFor="costPrice" className="text-sm font-medium mb-1">Cost Price</label>
              <input type="number" id="costPrice" name="costPrice" value={form.costPrice} onChange={handleInputChange} required className="p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500" step="0.01" />
            </div>
            <div className="flex flex-col">
              <label htmlFor="sellingPrice" className="text-sm font-medium mb-1">Selling Price</label>
              <input type="number" id="sellingPrice" name="sellingPrice" value={form.sellingPrice} onChange={handleInputChange} required className="p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500" step="0.01" />
            </div>
            <div className="flex flex-col">
              <label htmlFor="stockCount" className="text-sm font-medium mb-1">Stock Count</label>
              <input type="number" id="stockCount" name="stockCount" value={form.stockCount} onChange={handleInputChange} required className="p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md transition-colors duration-200">
            {editingProduct ? 'Update Product' : 'Add Product'}
          </button>
        </form>
      </div>

      <div className="bg-gray-800 dark:bg-white p-6 rounded-xl shadow-lg">
        <h3 className="text-2xl font-bold text-indigo-400 mb-4">Product List</h3>
        <div className="space-y-4">
          {products.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-600">No products added yet.</p>
          ) : (
            products.map(product => (
              <div key={product.id} className="bg-gray-700 dark:bg-gray-200 p-4 rounded-lg flex flex-col md:flex-row justify-between items-center space-y-2 md:space-y-0">
                <div className="flex-1 text-center md:text-left">
                  <p className="text-lg font-semibold text-white dark:text-gray-900">{product.name}</p>
                  <p className="text-sm text-gray-400 dark:text-gray-700">Cost: ${product.costPrice.toFixed(2)} | Selling: ${product.sellingPrice.toFixed(2)}</p>
                </div>
                <div className="text-center">
                  <p className="font-semibold text-white dark:text-gray-900">Stock: {product.stockCount}</p>
                </div>
                <div className="flex space-x-2">
                  <button onClick={() => handleEdit(product)} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm transition-colors duration-200">Edit</button>
                  <button onClick={() => handleDelete(product.id)} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm transition-colors duration-200">Delete</button>
                  </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// Sales Page Component
const SalesPage = ({ products, sales, db, userId }) => {
  const [form, setForm] = useState({ productId: '', quantity: '', alternativePrice: '', description: '' });
  const [saleToDelete, setSaleToDelete] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId || !form.productId || !form.quantity) {
      console.error("Please fill out all required fields.");
      return;
    }
    const salesRef = collection(db, `artifacts/${appId}/users/${userId}/sales`);
    try {
      const product = products.find(p => p.id === form.productId);

      if (!product) {
        console.error("Product not found.");
        return;
      }
      if (product.stockCount < parseInt(form.quantity, 10)) {
        console.error("Not enough stock to record this sale!");
        return;
      }

      await addDoc(salesRef, {
        productId: form.productId,
        quantity: parseInt(form.quantity, 10),
        alternativePrice: form.alternativePrice ? parseFloat(form.alternativePrice) : null,
        description: form.description,
        date: serverTimestamp()
      });

      const productDocRef = doc(db, `artifacts/${appId}/users/${userId}/products`, form.productId);
      await updateDoc(productDocRef, {
        stockCount: product.stockCount - parseInt(form.quantity, 10)
      });
      
      setForm({ productId: '', quantity: '', alternativePrice: '', description: '' });
    } catch (e) {
      console.error("Error adding sale:", e);
    }
  };

  const showDeleteModal = (sale) => {
    setSaleToDelete(sale);
  };
  
  const handleWrongSale = async () => {
    if (!userId || !saleToDelete) return;
    try {
      const saleRef = doc(db, `artifacts/${appId}/users/${userId}/sales`, saleToDelete.id);
      
      const productRef = doc(db, `artifacts/${appId}/users/${userId}/products`, saleToDelete.productId);
      const productSnap = await getDoc(productRef);
      if (productSnap.exists()) {
        const currentStock = productSnap.data().stockCount;
        const newStock = currentStock + saleToDelete.quantity;
        await updateDoc(productRef, {
          stockCount: newStock
        });
      }

      await deleteDoc(saleRef);
      setSaleToDelete(null);
    } catch (e) {
      console.error("Error handling wrong sale:", e);
    }
  };

  const handleDeleteSale = async () => {
    if (!userId || !saleToDelete) return;
    try {
      const saleRef = doc(db, `artifacts/${appId}/users/${userId}/sales`, saleToDelete.id);
      await deleteDoc(saleRef);
      setSaleToDelete(null);
    } catch (e) {
      console.error("Error deleting sale:", e);
    }
  };

  const cancelDelete = () => {
    setSaleToDelete(null);
  };

  const calculateProfit = (sale) => {
    const product = products.find(p => p.id === sale.productId);
    if (!product) return 0;
    const sellingPrice = sale.alternativePrice || product.sellingPrice;
    return (sellingPrice - product.costPrice) * sale.quantity;
  };
  
  const sortedSales = [...sales].sort((a, b) => b.date?.toDate() - a.date?.toDate());

  const deleteModalActions = [
    { label: "Wrong Sale", onClick: handleWrongSale, className: "bg-green-600 hover:bg-green-700 text-white" },
    { label: "Delete", onClick: handleDeleteSale, className: "bg-red-600 hover:bg-red-700 text-white" }
  ];

  return (
    <div>
      <div className="bg-gray-800 dark:bg-white p-6 rounded-xl shadow-lg mb-8">
        <h3 className="text-2xl font-bold text-indigo-400 mb-4">Record New Sale</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col">
            <label htmlFor="productId" className="text-sm font-medium mb-1">Product</label>
            <select id="productId" name="productId" value={form.productId} onChange={handleInputChange} required className="p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">Select a product</option>
              {products.map(p => (
                <option key={p.id} value={p.id}>{p.name} (Stock: {p.stockCount})</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col">
            <label htmlFor="quantity" className="text-sm font-medium mb-1">Quantity Sold (How many pieces)</label>
            <input type="number" id="quantity" name="quantity" value={form.quantity} onChange={handleInputChange} required className="p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500" min="1" />
          </div>
          <div className="flex flex-col">
            <label htmlFor="alternativePrice" className="text-sm font-medium mb-1">Alternative Selling Price (Optional)</label>
            <input type="number" id="alternativePrice" name="alternativePrice" value={form.alternativePrice} onChange={handleInputChange} className="p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500" step="0.01" />
          </div>
          <div className="flex flex-col">
            <label htmlFor="description" className="text-sm font-medium mb-1">Description (Optional)</label>
            <textarea id="description" name="description" value={form.description} onChange={handleInputChange} className="p-3 bg-gray-700 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg border border-gray-600 dark:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500" rows="2" />
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md transition-colors duration-200">
            Record Sale
          </button>
        </form>
      </div>
      
      <div className="bg-gray-800 dark:bg-white p-6 rounded-xl shadow-lg">
        <h3 className="text-2xl font-bold text-indigo-400 mb-4">Sales History</h3>
        <div className="space-y-4">
          {sortedSales.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-600">No sales recorded yet.</p>
          ) : (
            sortedSales.map(sale => {
              const product = products.find(p => p.id === sale.productId);
              const saleDate = sale.date?.toDate ? sale.date.toDate().toLocaleString() : 'N/A';
              return (
                <div key={sale.id} className="bg-gray-700 dark:bg-gray-200 p-4 rounded-lg flex flex-col md:flex-row justify-between items-center space-y-2 md:space-y-0">
                  <div className="flex-1 text-center md:text-left">
                    <p className="text-lg font-semibold text-white dark:text-gray-900">{product ? product.name : 'Unknown Product'}</p>
                    <p className="text-sm text-gray-400 dark:text-gray-700">Quantity: {sale.quantity} | Price: ${sale.alternativePrice ? sale.alternativePrice.toFixed(2) : (product ? product.sellingPrice.toFixed(2) : 'N/A')}</p>
                    {sale.description && <p className="text-sm text-gray-400 dark:text-gray-700 mt-1 italic">"{sale.description}"</p>}
                    <p className="text-xs text-gray-500 dark:text-gray-600 mt-1">Sold on: {saleDate}</p>
                  </div>
                  <div className="text-center md:text-right">
                    <p className="font-bold text-green-400 dark:text-green-600 text-lg">Profit: ${calculateProfit(sale).toFixed(2)}</p>
                    <button onClick={() => showDeleteModal(sale)} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm transition-colors duration-200 mt-2">Delete</button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
      
      {saleToDelete && (
        <ConfirmationModal
          message="What action would you like to take?"
          actions={deleteModalActions}
          onCancel={cancelDelete}
        />
      )}
    </div>
  );
};

// New Data Management Page Component
const DataManagementPage = ({ db, userId }) => {
  const [showEraseAllModal, setShowEraseAllModal] = useState(false);
  const [message, setMessage] = useState('');

  const handleEraseAll = async () => {
    if (!userId) {
      console.error("User not authenticated.");
      return;
    }
    
    setShowEraseAllModal(false);
    setMessage('Erasing all data...');

    try {
      const productsRef = collection(db, `artifacts/${appId}/users/${userId}/products`);
      const salesRef = collection(db, `artifacts/${appId}/users/${userId}/sales`);
      
      const batch = writeBatch(db);

      const productsSnapshot = await getDocs(productsRef);
      productsSnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      const salesSnapshot = await getDocs(salesRef);
      salesSnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      setMessage('All data has been successfully erased!');

    } catch (e) {
      console.error("Error erasing all data:", e);
      setMessage('An error occurred while erasing data.');
    }
  };

  const eraseAllModalActions = [
    { label: "Erase All", onClick: handleEraseAll, className: "bg-red-600 hover:bg-red-700 text-white" }
  ];

  return (
    <div className="bg-gray-800 dark:bg-white p-6 rounded-xl shadow-lg">
      <h3 className="text-2xl font-bold text-indigo-400 mb-4">Erase All Data</h3>
      <p className="text-gray-400 dark:text-gray-600 mb-4">
        This action is permanent and cannot be undone. It will delete all your products and sales records.
      </p>
      <button 
        onClick={() => setShowEraseAllModal(true)}
        className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md transition-colors duration-200"
      >
        Erase All
      </button>

      {message && <p className="mt-4 text-center text-green-500 dark:text-green-600">{message}</p>}
      
      {showEraseAllModal && (
        <ConfirmationModal
          message="Are you sure you want to erase ALL your data? This cannot be undone."
          actions={eraseAllModalActions}
          onCancel={() => setShowEraseAllModal(false)}
        />
      )}
    </div>
  );
};

export default App;
