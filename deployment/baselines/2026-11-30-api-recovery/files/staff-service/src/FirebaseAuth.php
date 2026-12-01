<?php
declare(strict_types=1);
namespace Staff;

class FirebaseAuthException extends \RuntimeException {}
final class FirebaseAuthUnavailableException extends FirebaseAuthException {}

/** Verifies Firebase JWT signatures/claims and checks current account state with Google.
 * Dependency callbacks are for isolated tests; production always uses fixed Google HTTPS URLs.
 */
final class FirebaseAuth {
    private const FAILURE_MESSAGE = 'Sign-in could not be verified. Please try again.';
    private const FUTURE_CLOCK_TOLERANCE_SECONDS = 5;

    public function __construct(private string $project, private string $apiKey, private mixed $certificates=null, private mixed $lookup=null) {}

    public function verify(string $token): array {
        // Expose only the safe failure message, regardless of the source of an error.
        try {
            if (!$this->project || !$this->apiKey || !function_exists('openssl_verify')) throw new FirebaseAuthUnavailableException();
            if (strlen($token)>16384) throw new \RuntimeException('Invalid token.');
            $parts=explode('.',$token);
            if (count($parts)!==3) throw new \RuntimeException('Invalid token.');
            $header=json_decode($this->decode($parts[0]),true,16,JSON_THROW_ON_ERROR);
            $claims=json_decode($this->decode($parts[1]),true,32,JSON_THROW_ON_ERROR);
            if (($header['alg']??'')!=='RS256' || !is_string($header['kid']??null)) throw new \RuntimeException('Invalid algorithm.');
            $now=time(); $uid=$claims['sub']??null;
            $latestTime=$now+self::FUTURE_CLOCK_TOLERANCE_SECONDS;
            if (($claims['aud']??'')!==$this->project || ($claims['iss']??'')!=='https://securetoken.google.com/'.$this->project ||
                !is_string($uid) || $uid==='' || strlen($uid)>128 || !preg_match('/^[\x21-\x7e]+$/D',$uid) ||
                !is_int($claims['exp']??null) || $claims['exp']<=$now ||
                !is_int($claims['iat']??null) || $claims['iat']>$latestTime ||
                !is_int($claims['auth_time']??null) || $claims['auth_time']>$latestTime) throw new \RuntimeException('Invalid claims.');
            $signature=$this->decode($parts[2]);
            $certs=$this->provider($this->certificates ?? fn() => $this->http('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'));
            if (!$certs || array_is_list($certs) || array_filter($certs, 'is_string') !== $certs) throw new FirebaseAuthUnavailableException();
            $pem=$certs[$header['kid']]??null;
            if ($pem===null) throw new \RuntimeException('Unknown signing key.');
            $verified=@openssl_verify($parts[0].'.'.$parts[1],$signature,$pem,OPENSSL_ALGO_SHA256);
            if ($verified===false || $verified===-1) throw new FirebaseAuthUnavailableException();
            if ($verified!==1) throw new \RuntimeException('Invalid signature.');
            $result=$this->provider(fn() => $this->lookup ? ($this->lookup)($token) : $this->http('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='.rawurlencode($this->apiKey),['idToken'=>$token]));
            $account=$result['users'][0]??[];
            if (($account['localId']??'')!==$uid || !empty($account['disabled']) || (int)($account['validSince']??0)>$claims['auth_time']) throw new \RuntimeException('Account unavailable.');
            return ['uid'=>$uid,'email'=>$account['email']??'','emailVerified'=>(bool)($account['emailVerified']??false),'expiresAt'=>$claims['exp']];
        } catch (FirebaseAuthUnavailableException) {
            throw new FirebaseAuthUnavailableException(self::FAILURE_MESSAGE);
        } catch (\Throwable) {
            throw new FirebaseAuthException(self::FAILURE_MESSAGE);
        }
    }
    private function provider(callable $request): array {
        try {
            return $request();
        } catch (FirebaseAuthException $error) {
            throw $error;
        } catch (\Throwable) {
            throw new FirebaseAuthUnavailableException();
        }
    }
    private function decode(string $value): string {
        if (!preg_match('/^[A-Za-z0-9_-]+$/D',$value)) throw new \RuntimeException('Invalid encoding.');
        $decoded=base64_decode(strtr($value,'-_','+/'),true);
        if ($decoded===false) throw new \RuntimeException('Invalid encoding.');
        return $decoded;
    }
    private function http(string $url, ?array $body=null): array {
        if (!function_exists('curl_init')) throw new FirebaseAuthUnavailableException();
        $curl=curl_init($url);
        if ($curl===false) throw new FirebaseAuthUnavailableException();
        try {
            $options=[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>10,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2];
            if ($body!==null) $options+=[CURLOPT_POST=>true,CURLOPT_HTTPHEADER=>['Content-Type: application/json'],CURLOPT_POSTFIELDS=>json_encode($body,JSON_THROW_ON_ERROR)];
            if (!curl_setopt_array($curl,$options)) throw new FirebaseAuthUnavailableException();
            $raw=curl_exec($curl);
            $status=curl_getinfo($curl,CURLINFO_HTTP_CODE);
        } finally {
            curl_close($curl);
        }
        if (!is_string($raw) || strlen($raw)>1048576) throw new FirebaseAuthUnavailableException();
        $data=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
        if (!is_array($data)) throw new FirebaseAuthUnavailableException();
        $code=$data['error']['message']??null;
        if ($body!==null && in_array($status,[400,401,403],true)
            && in_array($code,['INVALID_ID_TOKEN','TOKEN_EXPIRED','USER_DISABLED','USER_NOT_FOUND'],true)) {
            throw new FirebaseAuthException();
        }
        if ($status!==200 || isset($data['error'])) throw new FirebaseAuthUnavailableException();
        return $data;
    }
}
