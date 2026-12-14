import {
  useEffect,
  useState,
} from 'react';

import { toast } from 'react-toastify';

import { API_ENDPOINTS } from '../../config/api';
import { PostRequest } from '../../fetch/postRequest';
import { ConstraintCheck } from './components/ConstraintCheck';
import { NlpInterface } from './components/Interface';
import { NlpHeader } from './components/NlpHeader';

export const NlpCommandInterface = () => {
  const [btnA, setBtnA] = useState("Swap [Course A] and [Course B]");
  const [btnB, setBtnB] = useState("Assign [Lecturer] and [Course]");
  const [btnC, setBtnC] = useState("Cancel all sessions for [Date]");
  const [command, setCommand] = useState("");
  const [conflictDetails, setConflictDetails] = useState(null);
  const [parsedIntent, setParsedIntent] = useState(null);

  const {
    postData: postChanges,
    isLoading: changesIsLoading,
    error: changesError,
    data: changesData,
  } = PostRequest(API_ENDPOINTS.NLP_COMMAND, "");

  const handleChange = (e) => {
    const input = e.target.value;
    setCommand(input);
  };

  useEffect(() => {
    if (changesError) {
      toast.error(changesError);
    }
  }, [changesError]);

  const handleRunCommand = async () => {
    if (!command.trim()) return;
    setConflictDetails(null);
    try {
      const response = await postChanges("command", command);

      if (response?.data?.parsed_intent) {
        setParsedIntent(response.data.parsed_intent);
      }

      if (!response.ok) {
        toast.error(response.data.message || "Failed to execute command");
        return;
      }

      toast.success(response.data.message);
      setCommand("");
    } catch (error) {
      if (err?.parsedIntent) {
        setParsedIntent(err.parsedIntent);
      }

      if (err?.status === 409) {
        setConflictDetails(err.violations || []);
        toast.error(err.message || "Hard constraint conflict detected.");
        return;
      }

      toast.error(err?.message || "Failed to execute command");
    }
  };

  if (changesIsLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-[10px] md:p-[32px] ">
      <NlpHeader />
      <div className="flex flex-col md:flex-row gap-3 w-full">
        <NlpInterface
          text={command}
          setText={setCommand}
          handleChange={handleChange}
          handleSubmit={handleRunCommand}
          btnA={btnA}
          btnB={btnB}
          btnC={btnC}
        />

        <ConstraintCheck
          handleSubmit={handleRunCommand}
          conflictMessages={conflictDetails}
          parsedData={parsedIntent}
          disabled={!command.trim() || changesIsLoading}
        />
      </div>
    </div>
  );
};
