// Messages that have no fixed place on the page. <Toaster /> shows them.
let listener = () => {};
let nextId = 0;

export const setToastListener = (next) => {
  listener = next;
  return () => {
    listener = () => {};
  };
};

export const toast = {
  success: (message) => listener({ id: ++nextId, message }),
  // Stays until dismissed. `retry` is offered when trying again could help.
  error: (error, retry) =>
    listener({ id: ++nextId, message: error.message, error, retry }),
};
