export const downloadFile = ({
  data,
  fileName,
  fileType,
}: {
  data: any;
  fileName: string;
  fileType: string;
}) => {
  const blob = new Blob([data], { type: fileType });
  const a = document.createElement('a');
  a.download = fileName;
  a.href = window.URL.createObjectURL(blob);
  const clickEvt = new MouseEvent('click', {
    view: window,
    bubbles: true,
    cancelable: true,
  });
  a.dispatchEvent(clickEvt);
  a.remove();
};

export const convertToCSV = (arr: any[]) => {
  if (!arr || arr.length === 0) {
    return '';
  }
  const array = [Object.keys(arr[0])].concat(arr);
  return array
    .map((it) => {
      // Ensure values are properly quoted if they contain commas
      return Object.values(it).map(val => {
        const value = String(val);
        if (value.includes(',')) {
          return `"${value}"`;
        }
        return value;
      }).toString();
    })
    .join('\n');
};
