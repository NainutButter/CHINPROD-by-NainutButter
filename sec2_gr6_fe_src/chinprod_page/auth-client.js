(function () {
  async function request(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        method: options.method || 'POST',
        credentials: 'same-origin',
        headers: options.body === undefined
          ? {}
          : { 'Content-Type': 'application/json' },
        body: options.body === undefined
          ? undefined
          : JSON.stringify(options.body)
      });
    } catch (error) {
      throw new Error('Unable to connect to the server. Please try again.');
    }

    if (response.status === 204) {
      return null;
    }

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw new Error('The server returned an invalid response. Please try again.');
    }

    if (!response.ok) {
      throw new Error(
        payload && payload.error && payload.error.message
          ? payload.error.message
          : 'The request could not be completed.'
      );
    }

    return payload.data;
  }

  window.ChinprodAuth = {
    currentUser: () => request('/api/auth/me', { method: 'GET' }),
    login: (credentials) => request('/api/auth/login', { body: credentials }),
    logout: () => request('/api/auth/logout', { body: {} }),
    register: (registration) => request('/api/auth/register', { body: registration })
  };
}());
