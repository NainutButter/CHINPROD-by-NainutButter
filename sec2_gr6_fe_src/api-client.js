(function () {
  async function request(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        method: options.method || 'GET',
        credentials: 'same-origin',
        headers: options.body === undefined
          ? {}
          : { 'Content-Type': 'application/json' },
        body: options.body === undefined ? undefined : JSON.stringify(options.body)
      });
    } catch (error) {
      throw new Error('Unable to connect to the server. Please try again.');
    }

    if (response.status === 204) return null;
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw new Error('The server returned an invalid response. Please try again.');
    }
    if (!response.ok) {
      const requestError = new Error(
        payload && payload.error && payload.error.message
          ? payload.error.message
          : 'The request could not be completed.'
      );
      requestError.status = response.status;
      requestError.code = payload && payload.error ? payload.error.code : 'REQUEST_FAILED';
      throw requestError;
    }
    return payload.data;
  }

  window.ChinprodApi = { request };
}());
